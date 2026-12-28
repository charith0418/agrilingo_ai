
"""
Govi Saviya AI
Field-Level Disease Assessment - Version 1

Calculates observed disease-like symptom incidence
from multiple sampled field locations.

Does NOT diagnose disease or estimate infected land area.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

router = APIRouter(
    prefix="/api/field-assessment",
    tags=["Field Assessment"],
)


class LocationSample(BaseModel):
    location_name: str = Field(min_length=1)
    total_plants: int = Field(gt=0)
    symptomatic_plants: int = Field(ge=0)


class FieldAssessmentRequest(BaseModel):
    disease_name: str = Field(min_length=1)
    locations: list[LocationSample] = Field(min_length=1)


@router.post("/calculate")
def calculate_field_assessment(
    request: FieldAssessmentRequest,
):
    total_plants = 0
    total_symptomatic = 0
    location_results = []

    names = set()

    for location in request.locations:

        name = location.location_name.strip()

        if not name:
            raise HTTPException(
                status_code=422,
                detail="Location name cannot be blank.",
            )

        if name.lower() in names:
            raise HTTPException(
                status_code=422,
                detail=f"Duplicate location: {name}",
            )

        names.add(name.lower())

        if location.symptomatic_plants > location.total_plants:
            raise HTTPException(
                status_code=422,
                detail=(
                    f"{name}: symptomatic plants cannot "
                    "exceed total sampled plants."
                ),
            )

        incidence = (
            location.symptomatic_plants
            / location.total_plants
        ) * 100

        total_plants += location.total_plants
        total_symptomatic += location.symptomatic_plants

        location_results.append({
            "location_name": name,
            "total_plants": location.total_plants,
            "symptomatic_plants": location.symptomatic_plants,
            "symptomatic_percentage": round(
                incidence, 2
            ),
        })

    overall_incidence = (
        total_symptomatic / total_plants
    ) * 100

    return {
        "disease_under_assessment": request.disease_name,
        "number_of_locations": len(request.locations),
        "total_sampled_plants": total_plants,
        "total_symptomatic_plants": total_symptomatic,
        "sampled_incidence_percentage": round(
            overall_incidence, 2
        ),
        "location_results": location_results,
        "assessment_status": "Sample calculation completed",
        "requires_disease_confirmation": True,
        "note": (
            "This is the percentage of sampled plants "
            "recorded as symptomatic. It does not confirm "
            "the disease, measure lesion severity, or "
            "estimate the percentage of land infected. "
            "Field-wide inference requires a suitable "
            "sampling design."
        ),
    }
