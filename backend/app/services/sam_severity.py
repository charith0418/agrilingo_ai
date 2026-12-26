
"""
Govi Saviya AI
SAM 2.1 Tiny Leaf Severity Service - Experimental V7.2

- Automatic and manual SAM leaf selection
- Provisional brown, yellow, and pale discoloration
- Selected-leaf overlays and masks
- Optional original-pixel rectangular leaf crop

The crop is used only for experimental manual
leaf-specific classification.

Severity is NOT agriculturally validated.
"""

from __future__ import annotations

import base64
import logging
import math

from functools import lru_cache
from io import BytesIO
from pathlib import Path
from threading import Lock

import cv2
import numpy as np

from PIL import Image, ImageOps, UnidentifiedImageError


logger = logging.getLogger("govi_saviya.sam")

MODEL_LOCK = Lock()

SAM_WEIGHTS = (
    Path(__file__).resolve().parents[2]
    / "sam2.1_t.pt"
)

MAX_IMAGE_DIMENSION = 800
MIN_IMAGE_DIMENSION = 160

MIN_LEAF_FRACTION = 0.02
MAX_LEAF_FRACTION = 0.70
MIN_LEAF_ELONGATION = 1.6

MIN_CANDIDATE_PIXELS = 12

LOW_MAX = 5.0
MODERATE_MAX = 20.0

Image.MAX_IMAGE_PIXELS = 20_000_000


class SeverityCannotDetermine(ValueError):
    """Selected leaf assessment cannot be determined."""


# =====================================================
# MODEL
# =====================================================

@lru_cache(maxsize=1)
def _get_model():

    from ultralytics import SAM

    if not SAM_WEIGHTS.is_file():
        raise FileNotFoundError(
            f"SAM model not found: {SAM_WEIGHTS}"
        )

    logger.info("Loading SAM: %s", SAM_WEIGHTS)

    return SAM(str(SAM_WEIGHTS))


# =====================================================
# IMAGE UTILITIES
# =====================================================

def _encode_png(image: np.ndarray) -> str:

    ok, encoded = cv2.imencode(".png", image)

    if not ok:
        raise RuntimeError("PNG encoding failed")

    return base64.b64encode(
        encoded.tobytes()
    ).decode("ascii")


def _load_image(image_bytes: bytes) -> np.ndarray:

    if not image_bytes:
        raise SeverityCannotDetermine(
            "Image data is empty."
        )

    try:
        with Image.open(BytesIO(image_bytes)) as source:

            if source.format not in ("JPEG", "PNG"):
                raise SeverityCannotDetermine(
                    "Only JPEG and PNG are supported."
                )

            rgb = ImageOps.exif_transpose(
                source
            ).convert("RGB")

            width, height = rgb.size

            if min(width, height) < MIN_IMAGE_DIMENSION:
                raise SeverityCannotDetermine(
                    "Image resolution is too small."
                )

            scale = min(
                1.0,
                MAX_IMAGE_DIMENSION / max(width, height),
            )

            if scale < 1.0:

                rgb = rgb.resize(
                    (
                        max(1, round(width * scale)),
                        max(1, round(height * scale)),
                    ),
                    Image.Resampling.LANCZOS,
                )

            return cv2.cvtColor(
                np.asarray(rgb),
                cv2.COLOR_RGB2BGR,
            )

    except SeverityCannotDetermine:
        raise

    except (
        OSError,
        UnidentifiedImageError,
        Image.DecompressionBombError,
    ) as exc:

        raise SeverityCannotDetermine(
            "Invalid or damaged image."
        ) from exc


# =====================================================
# SELECT PROMPT
# =====================================================

def _select_prompt(
    width: int,
    height: int,
    point_x: float | None,
    point_y: float | None,
):

    if (point_x is None) != (point_y is None):

        raise SeverityCannotDetermine(
            "Provide both manual coordinates."
        )

    if point_x is None:

        return (
            (
                min(int(width * 0.55), width - 1),
                min(int(height * 0.50), height - 1),
            ),
            "automatic",
        )

    if not (
        math.isfinite(point_x)
        and math.isfinite(point_y)
        and 0 <= point_x <= 1
        and 0 <= point_y <= 1
    ):

        raise SeverityCannotDetermine(
            "Coordinates must be between 0 and 1."
        )

    return (
        (
            min(int(point_x * width), width - 1),
            min(int(point_y * height), height - 1),
        ),
        "manual",
    )


# =====================================================
# MASK VALIDATION
# =====================================================

def _evaluate_mask(
    candidate: np.ndarray,
    prompt: tuple[int, int],
    width: int,
    height: int,
):

    mask = cv2.resize(
        candidate.astype(np.float32),
        (width, height),
        interpolation=cv2.INTER_NEAREST,
    ) > 0.5

    x, y = prompt

    if not mask[y, x]:
        return None, -math.inf

    count, labels, _, _ = (
        cv2.connectedComponentsWithStats(
            mask.astype(np.uint8),
            connectivity=8,
        )
    )

    if count <= 1 or labels[y, x] == 0:
        return None, -math.inf

    component = labels == labels[y, x]

    fraction = float(component.mean())

    if not (
        MIN_LEAF_FRACTION
        <= fraction
        <= MAX_LEAF_FRACTION
    ):
        return None, -math.inf

    contours, _ = cv2.findContours(
        component.astype(np.uint8),
        cv2.RETR_EXTERNAL,
        cv2.CHAIN_APPROX_SIMPLE,
    )

    if not contours:
        return None, -math.inf

    a, b = cv2.minAreaRect(
        max(contours, key=cv2.contourArea)
    )[1]

    if min(a, b) <= 0:
        return None, -math.inf

    elongation = max(a, b) / min(a, b)

    if elongation < MIN_LEAF_ELONGATION:
        return None, -math.inf

    if (
        component[:, 0].mean() > 0.20
        or component[:, -1].mean() > 0.20
    ):
        return None, -math.inf

    score = (
        min(elongation, 12.0)
        - 3.0 * fraction
    )

    return (
        component.astype(np.uint8) * 255,
        score,
    )


# =====================================================
# SAM SEGMENTATION
# =====================================================

def _sam_leaf_mask(
    bgr: np.ndarray,
    point_x: float | None,
    point_y: float | None,
):

    height, width = bgr.shape[:2]

    prompt, mode = _select_prompt(
        width,
        height,
        point_x,
        point_y,
    )

    with MODEL_LOCK:

        prediction = _get_model().predict(
            source=bgr,
            points=[[prompt[0], prompt[1]]],
            labels=[1],
            device="cpu",
            verbose=False,
        )[0]

    if (
        prediction.masks is None
        or len(prediction.masks.data) == 0
    ):

        raise SeverityCannotDetermine(
            "SAM could not identify the leaf."
        )

    best_mask = None
    best_score = -math.inf

    for candidate in prediction.masks.data.cpu().numpy():

        mask, score = _evaluate_mask(
            candidate,
            prompt,
            width,
            height,
        )

        if mask is not None and score > best_score:

            best_mask = mask
            best_score = score

    if best_mask is None:

        raise SeverityCannotDetermine(
            "No suitable leaf mask was found. "
            "Tap directly inside a leaf."
        )

    return best_mask, prompt, mode


# =====================================================
# CLEAN COLOR REGIONS
# =====================================================

def _clean_regions(
    candidate: np.ndarray,
    leaf_mask: np.ndarray,
):

    kernel = cv2.getStructuringElement(
        cv2.MORPH_ELLIPSE,
        (3, 3),
    )

    candidate = cv2.bitwise_and(
        candidate,
        leaf_mask,
    )

    candidate = cv2.morphologyEx(
        candidate,
        cv2.MORPH_OPEN,
        kernel,
    )

    count, labels, stats, _ = (
        cv2.connectedComponentsWithStats(
            candidate,
            connectivity=8,
        )
    )

    cleaned = np.zeros_like(candidate)
    regions = 0

    for index in range(1, count):

        area = stats[index, cv2.CC_STAT_AREA]

        if area >= MIN_CANDIDATE_PIXELS:

            cleaned[labels == index] = 255
            regions += 1

    return cleaned, regions


# =====================================================
# V7 COLOR DETECTION
# =====================================================

def _detect_color_candidates(
    bgr: np.ndarray,
    leaf_mask: np.ndarray,
):

    blurred = cv2.GaussianBlur(
        bgr,
        (3, 3),
        0,
    )

    hsv = cv2.cvtColor(
        blurred,
        cv2.COLOR_BGR2HSV,
    )

    valid_leaf = cv2.erode(
        leaf_mask,
        cv2.getStructuringElement(
            cv2.MORPH_ELLIPSE,
            (3, 3),
        ),
        iterations=1,
    )

    leaf_count = max(
        1,
        cv2.countNonZero(valid_leaf),
    )

    definite_green = cv2.inRange(
        hsv,
        (38, 48, 35),
        (95, 255, 255),
    )

    green_reference = cv2.inRange(
        hsv,
        (35, 35, 35),
        (95, 255, 255),
    )

    green_pixels = cv2.countNonZero(
        cv2.bitwise_and(
            green_reference,
            valid_leaf,
        )
    )

    green_fraction = green_pixels / leaf_count

    brown = cv2.inRange(
        hsv,
        (5, 55, 25),
        (27, 255, 200),
    )

    dark = cv2.inRange(
        hsv,
        (0, 35, 0),
        (32, 255, 105),
    )

    yellow = cv2.inRange(
        hsv,
        (19, 65, 105),
        (34, 255, 255),
    )

    pale_neutral = cv2.inRange(
        hsv,
        (0, 0, 165),
        (179, 65, 255),
    )

    pale_pink = cv2.inRange(
        hsv,
        (0, 35, 145),
        (18, 135, 255),
    )

    pale = cv2.bitwise_or(
        pale_neutral,
        pale_pink,
    )

    if green_fraction < 0.10:
        pale[:] = 0

    not_green = cv2.bitwise_not(
        definite_green
    )

    raw_groups = {
        "brown_dark": cv2.bitwise_or(
            brown,
            dark,
        ),
        "yellow": yellow,
        "pale": pale,
    }

    masks = {}
    group_counts = {}

    for name, candidate in raw_groups.items():

        candidate = cv2.bitwise_and(
            candidate,
            not_green,
        )

        cleaned, count = _clean_regions(
            candidate,
            valid_leaf,
        )

        masks[name] = cleaned
        group_counts[name] = count

    combined = np.zeros_like(valid_leaf)

    for candidate in masks.values():

        combined = cv2.bitwise_or(
            combined,
            candidate,
        )

    combined, regions = _clean_regions(
        combined,
        valid_leaf,
    )

    return (
        combined,
        masks,
        regions,
        group_counts,
        green_fraction,
    )


# =====================================================
# ORIGINAL-PIXEL LEAF CROP - V7.2
# =====================================================

def _make_selected_leaf_crop(
    bgr: np.ndarray,
    leaf_mask: np.ndarray,
) -> bytes:
    """
    Create a rectangular crop around the SAM mask.

    IMPORTANT:
    - Original pixels are preserved.
    - Background is NOT changed to gray or white.
    - Bounding box can still contain nearby leaves.
    - Used experimentally for manual classification.
    """

    ys, xs = np.where(leaf_mask > 0)

    if len(xs) < 50:
        raise SeverityCannotDetermine(
            "Selected leaf is too small to crop."
        )

    height, width = bgr.shape[:2]

    leaf_width = int(xs.max() - xs.min() + 1)
    leaf_height = int(ys.max() - ys.min() + 1)

    # Small surrounding context.
    padding = max(
        6,
        round(max(leaf_width, leaf_height) * 0.03),
    )

    x0 = max(0, int(xs.min()) - padding)
    x1 = min(width, int(xs.max()) + padding + 1)

    y0 = max(0, int(ys.min()) - padding)
    y1 = min(height, int(ys.max()) + padding + 1)

    crop = bgr[y0:y1, x0:x1].copy()

    if crop.size == 0:
        raise SeverityCannotDetermine(
            "Selected leaf crop is empty."
        )

    success, encoded = cv2.imencode(
        ".jpg",
        crop,
        [cv2.IMWRITE_JPEG_QUALITY, 92],
    )

    if not success:
        raise SeverityCannotDetermine(
            "Could not create selected-leaf image."
        )

    return encoded.tobytes()


# =====================================================
# SEVERITY LEVEL
# =====================================================

def _provisional_severity(percent: float) -> str:

    if percent < LOW_MAX:
        return "Low"

    if percent < MODERATE_MAX:
        return "Moderate"

    return "High"


# =====================================================
# VISUALIZATIONS
# =====================================================

def _create_visualizations(
    bgr: np.ndarray,
    leaf_mask: np.ndarray,
    affected_mask: np.ndarray,
    prompt: tuple[int, int],
):

    overlay = bgr.copy()

    red_layer = np.zeros_like(overlay)
    red_layer[:] = (0, 0, 255)

    tinted = cv2.addWeighted(
        overlay,
        0.63,
        red_layer,
        0.37,
        0,
    )

    overlay[affected_mask > 0] = (
        tinted[affected_mask > 0]
    )

    contours, _ = cv2.findContours(
        leaf_mask,
        cv2.RETR_EXTERNAL,
        cv2.CHAIN_APPROX_SIMPLE,
    )

    cv2.drawContours(
        overlay,
        contours,
        -1,
        (0, 255, 0),
        2,
    )

    cv2.circle(
        overlay,
        prompt,
        5,
        (255, 0, 255),
        -1,
    )

    leaf_encoded = _encode_png(leaf_mask)
    affected_encoded = _encode_png(affected_mask)
    overlay_encoded = _encode_png(overlay)

    return {
        "leaf_mask_base64": leaf_encoded,
        "selected_leaf_mask_base64": leaf_encoded,
        "lesion_mask_base64": affected_encoded,
        "overlay_base64": overlay_encoded,
        "detection_overlay_base64": overlay_encoded,
    }


# =====================================================
# MAIN ASSESSMENT FUNCTION
# =====================================================

def estimate_sam_leaf_severity(
    image_bytes: bytes,
    include_overlay: bool = False,
    point_x: float | None = None,
    point_y: float | None = None,
    return_selected_leaf: bool = False,
) -> dict:

    bgr = _load_image(image_bytes)

    leaf_mask, prompt, mode = _sam_leaf_mask(
        bgr,
        point_x,
        point_y,
    )

    leaf_pixels = int(
        cv2.countNonZero(leaf_mask)
    )

    if leaf_pixels == 0:
        raise SeverityCannotDetermine(
            "Empty SAM leaf mask."
        )

    (
        combined,
        groups,
        region_count,
        region_types,
        green_fraction,
    ) = _detect_color_candidates(
        bgr,
        leaf_mask,
    )

    affected_pixels = int(
        cv2.countNonZero(combined)
    )

    brown_pixels = int(
        cv2.countNonZero(groups["brown_dark"])
    )

    yellow_pixels = int(
        cv2.countNonZero(groups["yellow"])
    )

    pale_pixels = int(
        cv2.countNonZero(groups["pale"])
    )

    def percentage(pixels: int) -> float:

        return round(
            100.0 * pixels / leaf_pixels,
            2,
        )

    affected_percent = percentage(affected_pixels)
    brown_percent = percentage(brown_pixels)
    yellow_percent = percentage(yellow_pixels)
    pale_percent = percentage(pale_pixels)

    quality_flags = []

    if green_fraction < 0.05:

        quality_flags.append(
            "insufficient_green_reference"
        )

    if (
        affected_percent >= MODERATE_MAX
        and brown_percent < 1.0
    ):

        quality_flags.append(
            "high_candidate_coverage_without_brown_evidence"
        )

    if green_fraction >= 0.05:

        severity_level = _provisional_severity(
            affected_percent
        )

    else:

        severity_level = "Cannot determine"

    result = {
        "status": "experimental_estimate",
        "selection_mode": mode,
        "severity_level": severity_level,
        "severity_validated": False,
        "severity_basis": (
            "Experimental image-color candidate coverage"
        ),
        "estimated_affected_area_percent": affected_percent,
        "estimated_brown_area_percent": brown_percent,
        "estimated_yellow_area_percent": yellow_percent,
        "estimated_pale_area_percent": pale_percent,
        "leaf_pixels": leaf_pixels,
        "affected_area_pixels": affected_pixels,
        "brown_area_pixels": brown_pixels,
        "candidate_regions": region_count,
        "candidate_region_types": region_types,
        "green_reference_fraction": round(
            green_fraction,
            3,
        ),
        "quality_flags": quality_flags,
        "severity_thresholds_provisional_percent": {
            "low_below": LOW_MAX,
            "moderate_below": MODERATE_MAX,
        },
        "method": (
            "SAM 2.1 Tiny + experimental OpenCV "
            "color filtering V7.2"
        ),
        "assessment_type": (
            "Selected visible paddy leaf only"
        ),
        "needs_human_review": True,
        "warning": (
            "PROVISIONAL visual-color estimate. "
            "Not validated disease severity. "
            "Lighting, aging, shadows and physical "
            "damage can change the result. "
            "Field-wide disease spread is not assessed."
        ),
        "prompt_point": {
            "x": prompt[0],
            "y": prompt[1],
        },
        "image_width": int(bgr.shape[1]),
        "image_height": int(bgr.shape[0]),
    }

    # Only requested by the backend's combined
    # manual assessment. Never return image bytes
    # directly in the public JSON response.
    if return_selected_leaf:

        result["_selected_leaf_jpeg"] = (
            _make_selected_leaf_crop(
                bgr,
                leaf_mask,
            )
        )

    if include_overlay:

        result.update(
            _create_visualizations(
                bgr,
                leaf_mask,
                combined,
                prompt,
            )
        )

    logger.info(
        "V7.2: mode=%s affected=%.2f%% severity=%s",
        mode,
        affected_percent,
        severity_level,
    )

    return result
