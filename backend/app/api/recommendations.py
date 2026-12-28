"""Public recommendation endpoints. No authentication or ML inference required."""
from typing import Literal

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, StrictInt

from app.services.recommendation_service import get_field_recommendations, get_recommendation

router = APIRouter(prefix="/api/recommendations", tags=["Agricultural Recommendations"])
Language = Literal["en", "si", "ta"]


class FieldRecommendationRequest(BaseModel):
    prediction_counts: dict[str, StrictInt]
    lang: Language = "en"


@router.get("/disease")
def disease_recommendation(disease: str = Query(..., min_length=1, max_length=150),
                           lang: Language = "en"):
    if not disease.strip():
        raise HTTPException(status_code=422, detail="Disease label must not be blank.")
    return get_recommendation(disease, lang)


@router.post("/field")
def field_recommendation(request: FieldRecommendationRequest):
    try:
        return get_field_recommendations(request.prediction_counts, request.lang)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
