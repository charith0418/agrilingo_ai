"""Source-based paddy guidance, independent of the ML model."""
import json
import re
from functools import lru_cache
from pathlib import Path

KNOWLEDGE_PATH = Path(__file__).resolve().parents[1] / "knowledge" / "paddy_diseases.json"
LANGUAGES = ("en", "si", "ta")


def normalize(label: str) -> str:
    return " ".join(re.findall(r"[\w]+", label.casefold().replace("_", " ")))


@lru_cache(maxsize=1)
def load_knowledge() -> dict:
    with KNOWLEDGE_PATH.open(encoding="utf-8") as file:
        return json.load(file)


def get_recommendation(disease: str, lang: str = "en") -> dict:
    if lang not in LANGUAGES:
        raise ValueError("Unsupported language")
    data = load_knowledge()
    common = data["common"][lang]
    label = normalize(disease)
    for key, entry in data["diseases"].items():
        aliases = [key, *entry["aliases"]]
        if label in {normalize(alias) for alias in aliases}:
            return {
                "status": "available",
                "input_disease": disease,
                "disease_id": key,
                "language": lang,
                "category": entry["category"],
                **entry["translations"][lang],
                "references": entry["references"],
                "disclaimer": common["disclaimer"],
                "expert_guidance": common["expert_guidance"],
            }
    return {
        "status": "not_available",
        "input_disease": disease,
        "disease_id": None,
        "language": lang,
        "message": common["unknown"],
        "references": [],
        "disclaimer": common["disclaimer"],
        "expert_guidance": common["expert_guidance"],
    }


def get_field_recommendations(prediction_counts: dict[str, int], lang: str = "en") -> dict:
    if lang not in LANGUAGES:
        raise ValueError("Unsupported language")
    if not prediction_counts or any(not label.strip() or type(count) is not int or count < 0
                                    for label, count in prediction_counts.items()):
        raise ValueError("Provide disease labels with nonnegative integer counts.")
    total = sum(prediction_counts.values())
    if not total:
        raise ValueError("At least one prediction is required.")
    grouped = {}
    for label, count in prediction_counts.items():
        if not count:
            continue
        guidance = get_recommendation(label, lang)
        key = guidance["disease_id"] or ("unknown:" + normalize(label))
        if key not in grouped:
            grouped[key] = {"sample_count": 0, "recommendation": guidance}
        grouped[key]["sample_count"] += count
    return {
        "language": lang,
        "total_samples": total,
        "sample_scope_note": load_knowledge()["common"][lang]["sample_note"],
        "results": [
            {**item, "sample_percentage": round(100 * item["sample_count"] / total, 2)}
            for item in sorted(grouped.values(), key=lambda item: -item["sample_count"])
        ],
    }
