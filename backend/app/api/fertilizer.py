from fastapi import APIRouter, HTTPException

from app.schemas.fertilizer import FertilizerCalculationRequest, FertilizerPlan
from app.services.fertilizer_service import (
    FertilizerAreaError,
    UnsupportedFertilizerProfile,
    available_profiles,
    calculate_fertilizer,
)

router = APIRouter(prefix="/api/fertilizer", tags=["Fertilizer Calculator"])


@router.get("/options")
def fertilizer_options():
    return available_profiles()


@router.post("/calculate", response_model=FertilizerPlan)
def fertilizer_calculation(request: FertilizerCalculationRequest):
    try:
        return calculate_fertilizer(request)
    except UnsupportedFertilizerProfile as exc:
        raise HTTPException(
            status_code=422,
            detail={"code": exc.reason, "sourceUrl": exc.source_url},
        ) from exc
    except FertilizerAreaError as exc:
        raise HTTPException(status_code=422, detail={"code": "areaOutOfRange"}) from exc
    except OverflowError as exc:
        raise HTTPException(status_code=422, detail={"code": "invalidPlantingDate"}) from exc