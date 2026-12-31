
"""
Govi Saviya AI
FastAPI Backend - Experimental V7.3

Features:
- Original EfficientNet-B0 disease classification
- SAM 2.1 Tiny leaf selection
- Experimental leaf severity assessment
- Automatic and manual leaf selection
- Selected-leaf crop classification in manual mode
- Inconclusive handling when AI and color evidence disagree
- Backward-compatible mobile API endpoints

Important:
This application provides preliminary AI predictions.
The color-based severity assessment is experimental
and has not been agriculturally validated.
"""

import logging
import math
from app.api.fertilizer import router as fertilizer_router
from app.api.chatbot import router as chatbot_router

from io import BytesIO
from app.api.recommendations import router as recommendations_router
from fastapi import (
    FastAPI,
    File,
    HTTPException,
    Query,
    UploadFile,
)

from fastapi.concurrency import run_in_threadpool

from PIL import (
    Image,
    ImageOps,
    UnidentifiedImageError,
)

from app.services.rice_classifier import (
    analyze_paddy_image,
)

from app.services.sam_severity import (
    estimate_sam_leaf_severity,
    SeverityCannotDetermine,
)

from app.api.field_assessment import router as field_assessment_router

from app.api.automatic_field_assessment import (
    router as automatic_field_assessment_router
)
from contextlib import asynccontextmanager

from app.database.connection import (
    database,
    connect_to_mongo,
    close_mongo_connection,
    create_database_indexes,
)
from app.api.auth import router as auth_router

# =====================================================
# CONFIGURATION

logging.basicConfig(level=logging.INFO)

logger = logging.getLogger("govi_saviya")

APP_VERSION = "7.3.0-experimental"

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
MAX_IMAGE_DIMENSION = 1600

Image.MAX_IMAGE_PIXELS = 20_000_000
@asynccontextmanager
async def lifespan(app: FastAPI):

    # Connect to MongoDB
    await connect_to_mongo()

    # Create required database indexes
    await create_database_indexes()

    app.state.database = database

    logger.info("Govi Saviya AI backend started successfully")

    try:
        yield

    finally:
        await close_mongo_connection()
        logger.info("Govi Saviya AI backend stopped")
# FASTAPI APPLICATION

app = FastAPI(
    title="Govi Saviya AI",
    description=(
        "Paddy disease classification using EfficientNet-B0 "
        "with SAM 2.1 Tiny leaf segmentation and experimental "
        "visual-color severity assessment."
    ),
    version=APP_VERSION,
    lifespan=lifespan,
)

app.include_router(recommendations_router)
app.include_router(field_assessment_router)
app.include_router(automatic_field_assessment_router)
app.include_router(fertilizer_router)
app.include_router(chatbot_router)
app.include_router(auth_router)


# HEALTH ENDPOINTS

@app.get("/")
def home():

    return {
        "application": "Govi Saviya AI",
        "status": "Running",
        "version": APP_VERSION,
        "features": [
            "Whole-image disease classification",
            "Experimental manual selected-leaf classification",
            "SAM 2.1 Tiny segmentation",
            "Automatic leaf selection",
            "Manual leaf selection",
            "Experimental visual severity",
            "Disease-color disagreement checks",
            "Segmentation overlays",
        ],
        "api_key_required": False,
    }

@app.get("/health")
async def health():

    mongodb_status = "connected"

    try:
        await app.state.database.command("ping")
    except Exception:
        mongodb_status = "disconnected"

    return {
        "ok": mongodb_status == "connected",
        "service": "Govi Saviya AI",
        "version": APP_VERSION,
        "mongodb": mongodb_status,
        "disease_model": "EfficientNet-B0",
        "leaf_model": "SAM 2.1 Tiny",
        "severity_method": (
            "Experimental OpenCV color candidates"
        ),
        "severity_validated": False,
        "manual_leaf_selection": True,
        "manual_crop_classification": True,
        "disagreement_check": True,
        "api_key_required": False,
    }
# =====================================================
# UPLOAD VALIDATION
# =====================================================

async def read_uploaded_image(
    file: UploadFile,
) -> bytes:

    try:

        if file.content_type not in {
            "image/jpeg",
            "image/png",
            "image/jpg",
        }:

            raise HTTPException(
                status_code=415,
                detail=(
                    "Only JPEG and PNG images are supported."
                ),
            )

        contents = await file.read(
            MAX_UPLOAD_BYTES + 1
        )

    finally:
        await file.close()

    if not contents:

        raise HTTPException(
            status_code=400,
            detail="Uploaded image is empty.",
        )

    if len(contents) > MAX_UPLOAD_BYTES:

        raise HTTPException(
            status_code=413,
            detail="Maximum image size is 10 MB.",
        )

    return contents


# =====================================================
# IMAGE PREPARATION
# =====================================================

def prepare_image(
    image_bytes: bytes,
) -> bytes:

    try:

        with Image.open(
            BytesIO(image_bytes)
        ) as original:

            if original.format not in {
                "JPEG",
                "PNG",
            }:

                raise ValueError(
                    "Unsupported image format"
                )

            image = ImageOps.exif_transpose(
                original
            ).convert("RGB")

            image.thumbnail(
                (
                    MAX_IMAGE_DIMENSION,
                    MAX_IMAGE_DIMENSION,
                )
            )

            output = BytesIO()

            image.save(
                output,
                format="JPEG",
                quality=90,
            )

            return output.getvalue()

    except (
        UnidentifiedImageError,
        OSError,
        ValueError,
        Image.DecompressionBombError,
    ) as exc:

        logger.warning(
            "Image validation failed: %s",
            type(exc).__name__,
        )

        raise HTTPException(
            status_code=400,
            detail="Upload a valid JPEG or PNG photo.",
        ) from exc


# =====================================================
# DISEASE CLASSIFICATION
# =====================================================

def classify_prepared_image(
    prepared_image: bytes,
) -> dict:

    try:

        result = analyze_paddy_image(
            prepared_image
        )

        if not isinstance(result, dict):

            raise ValueError(
                "Classifier returned an invalid result."
            )

        return result

    except Exception as exc:

        logger.exception(
            "Disease classification failed"
        )

        raise HTTPException(
            status_code=500,
            detail="Disease classification failed.",
        ) from exc


# =====================================================
# MANUAL COORDINATE VALIDATION
# =====================================================

def validate_manual_coordinates(
    point_x: float | None,
    point_y: float | None,
) -> None:

    if (point_x is None) != (point_y is None):

        raise HTTPException(
            status_code=422,
            detail=(
                "Provide both point_x and point_y, "
                "or leave both empty."
            ),
        )

    if point_x is None:
        return

    if not (
        math.isfinite(point_x)
        and math.isfinite(point_y)
        and 0 <= point_x <= 1
        and 0 <= point_y <= 1
    ):

        raise HTTPException(
            status_code=422,
            detail=(
                "Manual coordinates must be between 0 and 1."
            ),
        )


# =====================================================
# SAM LEAF ASSESSMENT
# =====================================================

def assess_prepared_leaf(
    prepared_image: bytes,
    include_overlay: bool = False,
    point_x: float | None = None,
    point_y: float | None = None,
    return_selected_leaf: bool = False,
) -> dict:

    selection_mode = (
        "manual"
        if point_x is not None and point_y is not None
        else "automatic"
    )

    try:

        logger.info(
            "Starting SAM assessment: %s",
            selection_mode,
        )

        result = estimate_sam_leaf_severity(
            prepared_image,
            include_overlay=include_overlay,
            point_x=point_x,
            point_y=point_y,
            return_selected_leaf=return_selected_leaf,
        )

        result["selection_mode"] = selection_mode

        return result

    except SeverityCannotDetermine as exc:

        logger.warning(
            "Leaf assessment unavailable: %s",
            str(exc),
        )

        return {
            "status": "cannot_determine",
            "selection_mode": selection_mode,
            "severity_level": "Cannot determine",
            "severity_validated": False,
            "estimated_affected_area_percent": None,
            "estimated_brown_area_percent": None,
            "reason": str(exc),
            "needs_human_review": True,
        }

    except Exception as exc:

        logger.exception(
            "SAM leaf assessment failed"
        )

        raise HTTPException(
            status_code=500,
            detail="Leaf assessment failed.",
        ) from exc


# =====================================================
# DISEASE-ONLY ENDPOINT
# =====================================================

@app.post("/api/detection/predict")
async def predict(
    file: UploadFile = File(...),
):

    contents = await read_uploaded_image(file)

    def run():

        prepared = prepare_image(contents)

        result = classify_prepared_image(
            prepared
        )

        return {
            **result,
            "classification_scope": "whole_image",
            "disclaimer": (
                "Preliminary whole-image classification. "
                "Severity is not measured by this endpoint."
            ),
        }

    return await run_in_threadpool(run)


# =====================================================
# SEVERITY-ONLY ENDPOINT
# =====================================================

@app.post("/api/detection/severity")
async def detect_severity(
    file: UploadFile = File(...),
    include_overlay: bool = False,
    point_x: float | None = Query(
        default=None,
        ge=0.0,
        le=1.0,
    ),
    point_y: float | None = Query(
        default=None,
        ge=0.0,
        le=1.0,
    ),
):

    validate_manual_coordinates(
        point_x,
        point_y,
    )

    contents = await read_uploaded_image(file)

    def run():

        prepared = prepare_image(contents)

        return assess_prepared_leaf(
            prepared_image=prepared,
            include_overlay=include_overlay,
            point_x=point_x,
            point_y=point_y,
        )

    return await run_in_threadpool(run)


# =====================================================
# COMBINED ASSESSMENT
# =====================================================

def run_combined_assessment(
    image_bytes: bytes,
    include_overlay: bool = False,
    point_x: float | None = None,
    point_y: float | None = None,
) -> dict:

    logger.info(
        "Starting combined paddy assessment"
    )

    prepared = prepare_image(image_bytes)

    is_manual = (
        point_x is not None
        and point_y is not None
    )

    # =================================================
    # STEP 1: WHOLE-IMAGE DISEASE PREDICTION
    # =================================================

    whole_prediction = classify_prepared_image(
        prepared
    )

    disease_result = whole_prediction.copy()

    classification_scope = "whole_image"

    classification_warning = (
        "The disease prediction applies to "
        "the complete uploaded photograph."
    )

    # =================================================
    # STEP 2: SAM LEAF ASSESSMENT
    # =================================================

    leaf_result = assess_prepared_leaf(
        prepared_image=prepared,
        include_overlay=include_overlay,
        point_x=point_x,
        point_y=point_y,
        return_selected_leaf=is_manual,
    )

    # =================================================
    # STEP 3: MANUAL LEAF CLASSIFICATION
    # =================================================

    selected_leaf_prediction = None

    # Internal crop bytes must not be returned
    # as ordinary JSON.
    selected_crop = leaf_result.pop(
        "_selected_leaf_jpeg",
        None,
    )

    if (
        is_manual
        and selected_crop is not None
        and leaf_result.get("status")
            == "experimental_estimate"
    ):

        try:

            selected_leaf_prediction = (
                classify_prepared_image(
                    selected_crop
                )
            )

            disease_result = (
                selected_leaf_prediction.copy()
            )

            classification_scope = (
                "selected_leaf_crop"
            )

            classification_warning = (
                "This prediction uses an experimental "
                "rectangular crop around the selected "
                "leaf. The crop may contain nearby "
                "leaves or background. Predictions "
                "require validation."
            )

            logger.info(
                "Selected-leaf model prediction: %s",
                disease_result.get(
                    "possible_disease"
                ),
            )

        except HTTPException:

            logger.warning(
                "Selected-leaf classification failed. "
                "Using whole-image prediction."
            )

            classification_warning = (
                "Selected-leaf classification failed. "
                "Whole-image prediction is shown."
            )

    elif is_manual:

        classification_warning = (
            "Selected-leaf crop was unavailable. "
            "Whole-image prediction is shown."
        )

    # =================================================
    # STEP 4: CLASSIFICATION INFORMATION
    # =================================================

    disease_result["classification_scope"] = (
        classification_scope
    )

    disease_result["classification_warning"] = (
        classification_warning
    )

    disease_result["needs_human_review"] = True

    # Preserve the actual prediction made by the model.
    predicted_disease = str(
        disease_result.get(
            "possible_disease",
            "",
        )
    )

    disease_result["raw_model_prediction"] = (
        predicted_disease
    )

    disease_result["prediction_status"] = (
        "preliminary"
    )

    # =================================================
    # STEP 5: DISEASE / COLOR EVIDENCE CHECK
    # =================================================

    affected_percent = leaf_result.get(
        "estimated_affected_area_percent"
    )

    is_disease_prediction = (
        predicted_disease.strip() != ""
        and "healthy" not in predicted_disease.lower()
    )

    # This rule applies only when:
    # - Manual leaf classification succeeded
    # - SAM assessment succeeded
    # - No candidate discoloration was detected
    # - The classifier predicted a non-Healthy class
    #
    # This does NOT establish that the leaf is healthy.
    # It reports disagreement between two methods.

    if (
        classification_scope == "selected_leaf_crop"
        and leaf_result.get("status")
            == "experimental_estimate"
        and isinstance(
            affected_percent,
            (int, float),
        )
        and affected_percent == 0.0
        and is_disease_prediction
    ):

        disease_result["prediction_status"] = (
            "inconclusive"
        )

        disease_result["possible_disease"] = (
            "Inconclusive"
        )

        disease_result["visual_evidence_warning"] = (
            f"EfficientNet-B0 suggested {predicted_disease}, "
            "but the experimental color detector found "
            "no candidate discoloration on the "
            "selected leaf. This does not prove "
            "that the leaf is healthy or rule out "
            "disease. Please inspect the image and "
            "consider volunteer review."
        )

        disease_result["needs_human_review"] = True

        logger.warning(
            "Inconclusive assessment: "
            "model=%s, affected=%.2f%%",
            predicted_disease,
            affected_percent,
        )

    elif (
        classification_scope == "selected_leaf_crop"
        and isinstance(
            affected_percent,
            (int, float),
        )
        and affected_percent < 1.0
        and is_disease_prediction
    ):

        disease_result["visual_evidence_warning"] = (
            f"EfficientNet-B0 suggested {predicted_disease}, "
            "but very little candidate discoloration "
            "was detected on the selected leaf. "
            "The model prediction and visual-color "
            "measurement need further review."
        )

        disease_result["needs_human_review"] = True

    # =================================================
    # STEP 6: FINAL RESPONSE
    # =================================================

    combined_status = (
        "completed"
        if leaf_result.get("status")
            == "experimental_estimate"
        else "partial"
    )

    return {
        "status": combined_status,

        "assessment_type": (
            "Paddy leaf assessment"
        ),

        # Existing mobile application field.
        "disease": disease_result,

        # Original whole-image prediction.
        "whole_image_prediction": (
            whole_prediction
        ),

        # Experimental selected-leaf prediction.
        "selected_leaf_prediction": (
            selected_leaf_prediction
        ),

        # SAM and OpenCV assessment.
        "leaf_assessment": leaf_result,

        # Convenience field.
        "severity_level": leaf_result.get(
            "severity_level",
            "Cannot determine",
        ),

        "severity_validated": False,

        "field_incidence": "Not assessed",

        "needs_human_review": True,

        "disclaimer": (
            "Disease predictions are preliminary. "
            "An Inconclusive result indicates "
            "disagreement between the model and "
            "experimental color measurement, "
            "not proof that the selected leaf is healthy. "
            "Selected-leaf classification and severity "
            "estimation require further validation. "
            "Field-wide disease incidence has not "
            "been assessed."
        ),
    }


# =====================================================
# COMBINED ASSESSMENT ENDPOINT
# =====================================================

@app.post("/api/detection/assess")
async def assess_paddy_leaf(
    file: UploadFile = File(...),
    include_overlay: bool = False,
    point_x: float | None = Query(
        default=None,
        ge=0.0,
        le=1.0,
    ),
    point_y: float | None = Query(
        default=None,
        ge=0.0,
        le=1.0,
    ),
):

    validate_manual_coordinates(
        point_x,
        point_y,
    )

    contents = await read_uploaded_image(file)

    logger.info(
        "Assessment image received: %d bytes",
        len(contents),
    )

    return await run_in_threadpool(
        run_combined_assessment,
        contents,
        include_overlay,
        point_x,
        point_y,
    )
