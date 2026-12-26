"""Govi Saviya AI - automatic field assessment.

Register this router alongside the existing field_assessment_router.
These endpoints report image predictions and experimental visible-leaf
discoloration estimates, not true field incidence or infected land area.
"""
import json
import logging
import math
from io import BytesIO
from statistics import mean
from collections import Counter
from typing import Any

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from fastapi.concurrency import run_in_threadpool
from PIL import Image, ImageOps, UnidentifiedImageError

from app.services.rice_classifier import analyze_paddy_image
from app.services.sam_severity import estimate_sam_leaf_severity, SeverityCannotDetermine

router = APIRouter(prefix="/api/field-assessment", tags=["Field Assessment"])
MAX_IMAGE_BYTES = 10 * 1024 * 1024


def _get(result: Any, name: str, default: Any = None) -> Any:
    return result.get(name, default) if isinstance(result, dict) else getattr(result, name, default)


@router.post("/automatic")
async def automatic_field_assessment(
    images: list[UploadFile] = File(...),
    location_names: str = Form(...),
):
    """Assess 3–10 leaf images taken at distinct predetermined field locations."""
    try:
        names = json.loads(location_names)
    except json.JSONDecodeError:
        raise HTTPException(status_code=422, detail="location_names must be a JSON array")

    if not isinstance(names, list) or not all(isinstance(n, str) for n in names):
        raise HTTPException(status_code=422, detail="location_names must be an array of strings")
    names = [n.strip() for n in names]
    if not 3 <= len(images) <= 10 or len(images) != len(names):
        raise HTTPException(status_code=422, detail="Submit 3–10 images, one per named location")
    if any(not n or len(n) > 60 for n in names) or len({n.casefold() for n in names}) != len(names):
        raise HTTPException(status_code=422, detail="Location names must be unique, non-empty, max 60 characters")

    # Retain the current mobile request and response format.
    contents: list[bytes] = []
    try:
        for uploaded in images:
            if uploaded.content_type not in ("image/jpeg", "image/png", "image/webp"):
                raise HTTPException(status_code=415, detail="Images must be JPEG, PNG or WebP")
            data = await uploaded.read(MAX_IMAGE_BYTES + 1)
            if not data or len(data) > MAX_IMAGE_BYTES:
                raise HTTPException(status_code=413, detail="Each image must be nonempty and <= 10 MB")
            contents.append(data)
    finally:
        for uploaded in images:
            await uploaded.close()

    # SAM and EfficientNet are blocking; keep the async request loop free.
    return await run_in_threadpool(_run_location_assessment, names, contents)


def _run_location_assessment(names: list[str], contents: list[bytes]) -> dict:
    observations = []
    for i, (name, data) in enumerate(zip(names, contents), start=1):
        logger.info("Location assessment %d/%d: %s", i, len(contents), name)
        item = _classify_leaf(data, i, name)

        # Normalize for SAM (including WebP and EXIF orientation).
        # Preserve the original classification input for existing clients.
        try:
            prepared = _prepare_summary_image(data)
        except ValueError:
            item.update(_unavailable_severity("cannot_determine", reason="invalid_image"))
        else:
            item.update(_assess_leaf_severity(prepared, i))

        observations.append(item)

    completed = [item for item in observations if item["analysis_status"] == "completed"]
    counts = Counter(item["possible_disease"] for item in completed)
    values = [
        item["estimated_affected_area_percent"]
        for item in observations
        if item["severity_status"] == "experimental_estimate"
    ]
    average = round(mean(values), 2) if values else None
    return {
        "assessment_type": "sampled_image_predictions",
        "total_locations": len(names),
        "successfully_analyzed_images": len(completed),
        "locations": observations,
        "prediction_counts": dict(counts),
        "valid_severity_estimates": len(values),
        "advisory_severity_estimates": sum(
            item.get("severity_advisory", False) for item in observations
        ),
        "unavailable_severity_estimates": sum(
            item["severity_status"] == "cannot_determine" for item in observations
        ),
        "severity_processing_errors": sum(
            item["severity_status"] == "failed" for item in observations
        ),
        "estimated_mean_sampled_leaf_severity_percent": average,
        "severity_display": "Cannot determine" if average is None else f"{average:.2f}%",
        "severity_validated": False,
        "needs_human_review": True,
        "field_incidence_percent": None,
        "field_infected_area_percent": None,
        "note": (
            "Predictions describe submitted sampled leaves. The experimental "
            "severity mean uses usable visible-leaf discoloration estimates, including estimates with the advisory color-evidence flag. "
            "It is not validated disease severity, plant incidence, or infected "
            "field area. Confirm uncertain results with a qualified reviewer."
        ),
    }


# Phase 2: keep the existing /automatic mobile contract and fixed-size prototype.
logger = logging.getLogger("govi_saviya.field_assessment")
ZONE_COUNT = 5
LEAVES_PER_ZONE = 3
TOTAL_IMAGES = ZONE_COUNT * LEAVES_PER_ZONE
MAX_TOTAL_BYTES = 50 * 1024 * 1024
MAX_PIXELS = 20_000_000
MAX_DIMENSION = 1600


def _validate_zones(location_names: str, image_count: int) -> list[str]:
    """Each image maps to the zone at the same index in location_names."""
    try:
        names = json.loads(location_names)
    except (json.JSONDecodeError, TypeError) as exc:
        raise HTTPException(422, "location_names must be a JSON array") from exc

    if (
        not isinstance(names, list)
        or image_count != TOTAL_IMAGES
        or len(names) != TOTAL_IMAGES
        or not all(isinstance(name, str) for name in names)
    ):
        raise HTTPException(422, "Submit exactly 15 images and 15 zone names")

    names = [name.strip() for name in names]
    if any(not name or len(name) > 60 for name in names):
        raise HTTPException(422, "Zone names must be nonempty, max 60 characters")

    # Treat differently capitalized names as the same zone.
    canonical: dict[str, str] = {}
    normalized = [
        canonical.setdefault(name.casefold(), name)
        for name in names
    ]
    counts = Counter(normalized)
    if len(counts) != ZONE_COUNT or any(
        count != LEAVES_PER_ZONE for count in counts.values()
    ):
        raise HTTPException(422, "Provide exactly 5 zones, 3 images per zone")
    return normalized


def _prepare_summary_image(data: bytes) -> bytes:
    """Validate actual image data, correct orientation, and normalize to JPEG."""
    try:
        with Image.open(BytesIO(data)) as source:
            if source.format not in {"JPEG", "PNG", "WEBP"}:
                raise ValueError("Unsupported format")
            if source.width * source.height > MAX_PIXELS:
                raise ValueError("Image pixel limit exceeded")
            image = ImageOps.exif_transpose(source).convert("RGB")
            if min(image.size) < 160:
                raise ValueError("Image resolution is too small")
            image.thumbnail((MAX_DIMENSION, MAX_DIMENSION))
            buffer = BytesIO()
            image.save(buffer, format="JPEG", quality=90)
            return buffer.getvalue()
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError) as exc:
        raise ValueError("Invalid, oversized, or low-resolution leaf photo") from exc


# This flag is an advisory about color evidence, not the SAM service's
# "Cannot determine" state. Let the existing SAM service decide its level,
# while still excluding insufficient green reference and unknown flags.
ADVISORY_SEVERITY_FLAGS = {"high_candidate_coverage_without_brown_evidence"}


def _severity_rejection_reason(result: dict) -> str | None:
    if result.get("status") != "experimental_estimate":
        return "service_cannot_determine"
    if result.get("severity_level") in (None, "Cannot determine"):
        return "service_cannot_determine"
    flags = result.get("quality_flags") or []
    if any(flag not in ADVISORY_SEVERITY_FLAGS for flag in flags):
        return "blocking_quality_flag"
    value = result.get("estimated_affected_area_percent")
    if (
        isinstance(value, bool)
        or not isinstance(value, (int, float))
        or not math.isfinite(value)
        or not 0 <= value <= 100
    ):
        return "invalid_percentage"
    return None


def _valid_severity(result: dict) -> float | None:
    """Return only a usable experimental visible-color estimate."""
    if _severity_rejection_reason(result) is not None:
        return None
    return float(result["estimated_affected_area_percent"])


def _classify_leaf(image: bytes, index: int, name: str) -> dict:
    item = {
        "location_number": index,
        "location_name": name,
        "possible_disease": None,
        "model_score_percent": None,
        "is_healthy_prediction": None,
        "analysis_status": "failed",
    }
    try:
        prediction = analyze_paddy_image(image)
        disease = _get(prediction, "possible_disease")
        if not isinstance(disease, str) or not disease.strip():
            raise ValueError("Missing disease label")
        raw_score = _get(prediction, "model_score")
        score = float(raw_score) if raw_score is not None else None
        if score is not None and (not math.isfinite(score) or not 0 <= score <= 100):
            score = None
        item.update({
            "possible_disease": disease.strip(),
            "model_score_percent": round(score, 2) if score is not None else None,
            "is_healthy_prediction": "healthy" in disease.casefold(),
            "analysis_status": "completed",
        })
    except Exception:
        logger.exception("Classification failed for image %d", index)
    return item


def _unavailable_severity(
    status: str,
    quality_flags: list[str] | None = None,
    reason: str = "service_cannot_determine",
) -> dict:
    return {
        "severity_status": status,
        "estimated_affected_area_percent": None,
        "severity_level": "Cannot determine",
        "severity_display": "Cannot determine",
        "severity_validated": False,
        "severity_advisory": False,
        "severity_reason": reason,
        "quality_flags": quality_flags or [],
    }


def _assess_leaf_severity(image: bytes, index: int) -> dict:
    """Reuse the same SAM/OpenCV service as single-leaf assessment."""
    try:
        result = estimate_sam_leaf_severity(
            image,
            include_overlay=False,
            return_selected_leaf=False,
        )
        flags = result.get("quality_flags") or []
        value = _valid_severity(result)

        logger.info(
            "Field severity image=%d service_status=%s level=%s raw_percent=%s flags=%s",
            index,
            result.get("status"),
            result.get("severity_level"),
            result.get("estimated_affected_area_percent"),
            flags,
        )
        if value is None:
            reason = _severity_rejection_reason(result) or "invalid_percentage"
            logger.warning("Field severity image=%d excluded: %s", index, reason)
            return _unavailable_severity("cannot_determine", flags, reason)

        advisory = bool(flags)
        return {
            "severity_status": "experimental_estimate",
            "estimated_affected_area_percent": value,
            "severity_level": result["severity_level"],
            "severity_display": f"{value:.2f}%",
            "severity_validated": False,
            "severity_advisory": advisory,
            "severity_reason": "advisory_color_evidence" if advisory else None,
            "quality_flags": flags,
        }
    except SeverityCannotDetermine as exc:
        logger.warning("Field severity image=%d cannot determine: %s", index, exc)
        return _unavailable_severity("cannot_determine", reason="segmentation_unavailable")
    except Exception:
        logger.exception("Severity failed for image %d", index)
        return _unavailable_severity("failed", reason="processing_error")


def _run_field_summary(
    names: list[str],
    images: list[bytes],
    include_leaf_details: bool = False,
) -> dict:
    """Run models sequentially in a worker thread, then aggregate usable leaves."""
    values: list[float] = []
    valid_zones: set[str] = set()
    prediction_counts: Counter[str] = Counter()
    classification_success = 0
    severity_unavailable = 0
    severity_errors = 0
    advisory_count = 0
    details: list[dict] = []
    zone_leaf_numbers: Counter[str] = Counter()

    for index, (zone, image) in enumerate(zip(names, images), start=1):
        logger.info("Phase 2 image %d/%d", index, TOTAL_IMAGES)
        item = _classify_leaf(image, index, zone)
        if item["analysis_status"] == "completed":
            prediction_counts[item["possible_disease"]] += 1
            classification_success += 1

        item.update(_assess_leaf_severity(image, index))
        if item["severity_status"] == "experimental_estimate":
            values.append(item["estimated_affected_area_percent"])
            valid_zones.add(zone)
            advisory_count += int(item.get("severity_advisory", False))
        elif item["severity_status"] == "failed":
            severity_errors += 1
        else:
            severity_unavailable += 1

        if include_leaf_details:
            zone_leaf_numbers[zone] += 1
            details.append({
                **item,
                "zone_name": zone,
                "leaf_number": zone_leaf_numbers[zone],
            })

    valid_count = len(values)
    average = round(mean(values), 2) if values else None
    status = (
        "cannot_determine" if not values
        else "completed" if valid_count == TOTAL_IMAGES and classification_success == TOTAL_IMAGES
        else "partial"
    )

    response = {
        "status": status,
        "assessment_type": "sampled_leaf_visual_severity",
        "total_zones": ZONE_COUNT,
        "photos_per_zone": LEAVES_PER_ZONE,
        "total_images": TOTAL_IMAGES,
        "successfully_analyzed_images": classification_success,
        "valid_severity_estimates": valid_count,
        "advisory_severity_estimates": advisory_count,
        "unavailable_severity_estimates": severity_unavailable,
        "severity_processing_errors": severity_errors,
        "zones_with_valid_severity": len(valid_zones),
        "estimated_mean_sampled_leaf_severity_percent": average,
        "severity_display": "Cannot determine" if average is None else f"{average:.2f}%",
        "severity_validated": False,
        "needs_human_review": True,
        "prediction_counts": dict(prediction_counts),
        "field_incidence_percent": None,
        "field_infected_area_percent": None,
        "note": (
            "Experimental unweighted mean of visual discoloration on usable sampled "
            "leaves, including advisory color-evidence estimates. Missing estimates are excluded. It is not validated disease "
            "severity, plant incidence, or the percentage of infected field area. "
            "The 15-photo sampling protocol is a prototype."
        ),
    }
    if include_leaf_details:
        response["leaf_details"] = details
    return response


@router.post("/automatic-summary")
async def automatic_field_summary(
    images: list[UploadFile] = File(...),
    location_names: str = Form(...),
    include_leaf_details: bool = False,
):
    """Five zones, three leaf photos per zone; return a single field summary."""
    contents: list[bytes] = []
    total_bytes = 0
    try:
        names = _validate_zones(location_names, len(images))
        for index, uploaded in enumerate(images, start=1):
            if uploaded.content_type not in (
                "image/jpeg", "image/jpg", "image/png", "image/webp"
            ):
                raise HTTPException(415, f"Image {index}: JPEG, PNG or WebP required")
            data = await uploaded.read(MAX_IMAGE_BYTES + 1)
            if not data:
                raise HTTPException(400, f"Image {index} is empty")
            if len(data) > MAX_IMAGE_BYTES:
                raise HTTPException(413, f"Image {index} exceeds 10 MB")
            total_bytes += len(data)
            if total_bytes > MAX_TOTAL_BYTES:
                raise HTTPException(413, "Combined uploads exceed 50 MB")
            try:
                prepared = await run_in_threadpool(_prepare_summary_image, data)
            except ValueError as exc:
                raise HTTPException(400, f"Image {index}: {exc}") from exc
            contents.append(prepared)
    finally:
        for uploaded in images:
            await uploaded.close()

    return await run_in_threadpool(_run_field_summary, names, contents, include_leaf_details)
