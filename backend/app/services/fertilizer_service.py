import json
from datetime import timedelta
from decimal import Decimal, ROUND_HALF_UP
from functools import lru_cache
from pathlib import Path

from app.schemas.fertilizer import FertilizerCalculationRequest, FertilizerPlan

DATA_FILE = Path(__file__).resolve().parents[1] / "knowledge" / "fertilizer_recommendations.json"
FERTILIZERS = ("urea", "tsp", "mop", "zincSulphate")
HECTARES_PER_ACRE = Decimal("0.40468564224")
GUIDANCE = {
    "en": [
        "This is a general published schedule for the selected zone, water supply and maturity group, not a field-specific prescription.",
        "The dates are planned dates from crop establishment. Do not combine missed applications or repeat fertilizer already applied. Confirm changes with an agricultural officer.",
        "Confirm that the selected zone applies to your field. Soil-test results and local conditions may require different rates.",
        "The totals cover the whole crop schedule and are not a single application. Use the individual schedule rows for planning.",
    ],
    "si": [
        "මෙය තෝරාගත් කලාපය, ජල සැපයුම සහ වී වගා කාලය සඳහා වන සාමාන්‍ය නිල වගුවකි. ඔබේ කුඹුරටම සකස් කළ නිර්දේශයක් නොවේ.",
        "දිනයන් වගාව ආරම්භ කළ දිනය අනුව සැලසුම් කළ ඒවාය. මඟහැරුණු පොහොර වාර එකවර යොදන්න හෝ කලින් යෙදූ පොහොර නැවත යොදන්න එපා. වෙනස්කම් සඳහා කෘෂිකර්ම නිලධාරියෙකුගෙන් විමසන්න.",
        "තෝරාගත් කලාපය ඔබේ කුඹුරට අදාළදැයි තහවුරු කරන්න. පස් පරීක්ෂණ සහ ප්‍රාදේශීය තත්ත්ව අනුව ප්‍රමාණ වෙනස් විය හැක.",
        "මුළු ප්‍රමාණය සම්පූර්ණ වගා කාලයටම අදාළ වේ. එකවර යෙදිය යුතු ප්‍රමාණයක් නොවේ. සැලසුම් කිරීමට එක් එක් පොහොර වාරය බලන්න.",
    ],
    "ta": [
        "இது தேர்ந்தெடுத்த வலயம், நீர் வழங்கல் மற்றும் நெல் வயதுப் பிரிவுக்கான பொதுவான வெளியிடப்பட்ட அட்டவணை; உங்கள் வயலுக்கான தனிப்பட்ட பரிந்துரை அல்ல.",
        "திகதிகள் பயிர் நிறுவிய நாளிலிருந்து திட்டமிடப்பட்டவை. தவறிய உரப் பயன்பாடுகளை ஒன்றாகச் சேர்க்கவோ ஏற்கெனவே இட்ட உரத்தை மீண்டும் இடவோ வேண்டாம். மாற்றங்களுக்கு விவசாய அதிகாரியிடம் கேளுங்கள்.",
        "தேர்ந்தெடுத்த வலயம் உங்கள் வயலுக்குப் பொருந்துகிறதா என்பதை உறுதிசெய்யுங்கள். மண் பரிசோதனையும் உள்ளூர் நிலைமைகளும் உர அளவை மாற்றலாம்.",
        "மொத்த அளவு முழுப் பயிர்க் காலத்திற்கானது; ஒரே தடவையில் இட வேண்டிய அளவு அல்ல. திட்டமிட ஒவ்வொரு அட்டவணை வரியையும் பாருங்கள்.",
    ],
}


class FertilizerAreaError(ValueError):
    pass


class UnsupportedFertilizerProfile(Exception):
    def __init__(self, reason: str, source_url: str | None = None):
        self.reason = reason
        self.source_url = source_url


def _key(profile):
    return profile["zone"], profile["irrigation"], profile["maturityMonths"]


@lru_cache(maxsize=1)
def load_dataset():
    document = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    seen = set()
    for profile in document["profiles"]:
        key = _key(profile)
        if key in seen:
            raise ValueError("Duplicate fertilizer profile")
        seen.add(key)
        rows = profile["schedule"]
        weeks = [row["week"] for row in rows]
        expected_weeks = {3: [0, 2, 4, 6, 7], 3.5: [0, 2, 4, 6, 8], 4: [0, 2, 4, 7, 9]}
        if weeks != expected_weeks[profile["maturityMonths"]]:
            raise ValueError("Unexpected application weeks")
        for row in rows:
            rates = row["ratesKgPerHectare"]
            if set(rates) != set(FERTILIZERS) or any(type(v) is not int or v < 0 for v in rates.values()):
                raise ValueError("Invalid dataset rate")
        sums = {name: sum(row["ratesKgPerHectare"][name] for row in rows) for name in FERTILIZERS}
        if sums != profile["publishedTotalsKgPerHectare"]:
            raise ValueError("Schedule totals do not match published totals")
    for profile in document["withheld"]:
        key = _key(profile)
        if key in seen:
            raise ValueError("Conflicting available and withheld profile")
        seen.add(key)
    return document


def available_profiles():
    document = load_dataset()
    return {
        "version": document["version"],
        "publisher": document["publisher"],
        "scope": document["scope"],
        "available": [
            {name: profile[name] for name in ("zone", "irrigation", "maturityMonths", "sourceUrl")}
            for profile in document["profiles"]
        ],
        "withheld": document["withheld"],
    }


def _rounded(value: Decimal, places: str) -> float:
    return float(value.quantize(Decimal(places), rounding=ROUND_HALF_UP))


def calculate_fertilizer(request: FertilizerCalculationRequest) -> FertilizerPlan:
    dataset = load_dataset()
    key = request.zone, request.irrigation, request.maturityMonths
    profile = next((p for p in dataset["profiles"] if _key(p) == key), None)
    if profile is None:
        unavailable = next((p for p in dataset["withheld"] if _key(p) == key), None)
        raise UnsupportedFertilizerProfile(
            unavailable["reason"] if unavailable else "profileUnavailable",
            unavailable["sourceUrl"] if unavailable else None,
        )

    area = Decimal(str(request.area))
    hectares = area * HECTARES_PER_ACRE if request.unit == "acre" else area
    # Prevent nonsensical numeric ranges from producing unsafe or non-finite output.
    if not Decimal("0.0001") <= hectares <= Decimal("10000"):
        raise FertilizerAreaError("Area outside supported range (0.0001–10000 hectares)")

    def items(rates):
        return [
            {"type": name, "rateKgPerHectare": rates[name],
             "quantityKg": _rounded(Decimal(rates[name]) * hectares, "0.001")}
            for name in FERTILIZERS if rates[name] > 0
        ]

    schedule = []
    for row in profile["schedule"]:
        days = row["week"] * 7
        planned_date = None
        if request.plantingDate is not None:
            planned_date = request.plantingDate + timedelta(days=days)
        schedule.append({
            "week": row["week"],
            "daysAfterEstablishment": days,
            "plannedDate": planned_date,
            "items": items(row["ratesKgPerHectare"]),
        })
    return FertilizerPlan(
        area=request.area,
        unit=request.unit,
        areaInHectares=_rounded(hectares, "0.000001"),
        zone=request.zone,
        irrigation=request.irrigation,
        maturityMonths=request.maturityMonths,
        plantingDate=request.plantingDate,
        basis="generalPublishedSchedule",
        totals=items(profile["publishedTotalsKgPerHectare"]),
        schedule=schedule,
        source={
            "publisher": dataset["publisher"],
            "url": profile["sourceUrl"],
            "retrievedOn": dataset["retrievedOn"],
            "datasetVersion": dataset["version"],
        },
        guidance=GUIDANCE[request.language],
    )