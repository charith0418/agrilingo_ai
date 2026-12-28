from datetime import date
from typing import Literal, Optional

from pydantic import BaseModel, Field

Zone = Literal["dryIntermediate", "wet"]
Irrigation = Literal["irrigated", "rainfed"]
MaturityMonths = Literal[3, 3.5, 4]
AreaUnit = Literal["acre", "hectare"]
Language = Literal["en", "si", "ta"]
FertilizerName = Literal["urea", "tsp", "mop", "zincSulphate"]


class FertilizerCalculationRequest(BaseModel):
    # The farmer must explicitly choose the applicable zone, water supply and
    # maturity group. Do not infer them from an ambiguous variety or stage.
    area: float = Field(..., gt=0, allow_inf_nan=False, strict=True)
    unit: AreaUnit
    zone: Zone
    irrigation: Irrigation
    maturityMonths: MaturityMonths
    plantingDate: Optional[date] = None
    language: Language = "en"


class FertilizerQuantity(BaseModel):
    type: FertilizerName
    rateKgPerHectare: float
    quantityKg: float


class ScheduledApplication(BaseModel):
    week: int
    daysAfterEstablishment: int
    plannedDate: Optional[date] = None
    items: list[FertilizerQuantity]


class FertilizerSource(BaseModel):
    publisher: str
    url: str
    retrievedOn: date
    datasetVersion: str


class FertilizerPlan(BaseModel):
    area: float
    unit: AreaUnit
    areaInHectares: float
    zone: Zone
    irrigation: Irrigation
    maturityMonths: MaturityMonths
    plantingDate: Optional[date]
    basis: Literal["generalPublishedSchedule"]
    totals: list[FertilizerQuantity]
    schedule: list[ScheduledApplication]
    source: FertilizerSource
    guidance: list[str]