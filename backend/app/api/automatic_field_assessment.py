"""Automatic sampled field assessment using the EXISTING rice classifier.

Register this router alongside the existing field_assessment_router.
This endpoint reports *image prediction distribution*, not true field incidence
or infected land area. One representative leaf image is expected per location.
"""
import json
from collections import Counter
from typing import Any

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.services.rice_classifier import analyze_paddy_image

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

    # Validate every file before running expensive inference.
    contents: list[bytes] = []
    for uploaded in images:
        if uploaded.content_type not in ("image/jpeg", "image/png", "image/webp"):
            raise HTTPException(status_code=415, detail="Images must be JPEG, PNG or WebP")
        data = await uploaded.read(MAX_IMAGE_BYTES + 1)
        if not data or len(data) > MAX_IMAGE_BYTES:
            raise HTTPException(status_code=413, detail="Each image must be nonempty and <= 10 MB")
        contents.append(data)

    observations = []
    for i, (name, data) in enumerate(zip(names, contents), start=1):
        try:
            prediction = analyze_paddy_image(data)
            disease = str(_get(prediction, "possible_disease", "Unknown"))
            raw_score = _get(prediction, "model_score")
            confidence = float(raw_score) if raw_score is not None else None
            # Existing project classifier uses scores 0..100.
            if confidence is not None:
                confidence = round(confidence, 2)
            observations.append({
                "location_number": i,
                "location_name": name,
                "possible_disease": disease,
                "model_score_percent": confidence,
                "is_healthy_prediction": "healthy" in disease.casefold(),
                "analysis_status": "completed",
            })
        except Exception:
            # Do not fabricate a disease label for an unsuccessful image.
            observations.append({
                "location_number": i,
                "location_name": name,
                "possible_disease": None,
                "model_score_percent": None,
                "is_healthy_prediction": None,
                "analysis_status": "failed",
            })

    completed = [item for item in observations if item["analysis_status"] == "completed"]
    counts = Counter(item["possible_disease"] for item in completed)
    return {
        "assessment_type": "sampled_image_predictions",
        "total_locations": len(names),
        "successfully_analyzed_images": len(completed),
        "locations": observations,
        "prediction_counts": dict(counts),
        "field_incidence_percent": None,
        "field_infected_area_percent": None,
        "note": (
            "Image predictions describe only the submitted sampled leaves. "
            "They do not measure disease incidence among plants or the affected land area. "
            "For incidence, collect representative plant counts with the existing "
            "/api/field-assessment/calculate endpoint. Confirm uncertain results "
            "with a qualified reviewer."
        ),
    }
