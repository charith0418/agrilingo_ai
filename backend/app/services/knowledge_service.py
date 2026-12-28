import json
import unicodedata

from pathlib import Path


KNOWLEDGE_PATH = (
    Path(__file__).resolve().parents[1]
    / "knowledge"
    / "paddy_diseases.json"
)

EXTRA_KEYWORDS = {
    "bacterial_leaf_blight": [
        "leaf blight",
        "wet streaks",
        "wet-looking streaks",
        "කොළ අංගමාරය",
        "කොළ අග වියළීම",
        "තෙත් පැහැති ඉරි",
        "இலைக் கருகல்",
        "ஈரமான கோடுகள்",
    ],
    "brown_spot": [
        "brown spots",
        "brown lesions",
        "brown patches",
        "දුඹුරු ලප",
        "දුඹුරු පුල්ලි",
        "දුඹුරු පැල්ලම්",
        "பழுப்புப் புள்ளிகள்",
        "பழுப்பு நிறப் புள்ளிகள்",
    ],
    "healthy": [
        "healthy model prediction",
        "healthy ai result",
        "නිරෝගී AI ප්‍රතිඵලය",
        "ஆரோக்கியமானது AI கணிப்பு",
    ],
}


class KnowledgeServiceError(Exception):
    pass


def normalize_text(value: str) -> str:
    value = unicodedata.normalize(
        "NFKC",
        value,
    ).casefold()

    characters = []

    for character in value:
        category = unicodedata.category(character)

        if category.startswith(("L", "M", "N")):
            characters.append(character)
        elif character in ("\u200c", "\u200d"):
            continue
        else:
            characters.append(" ")

    return " ".join(
        "".join(characters).split()
    )


def contains_keyword(
    message: str,
    keyword: str,
) -> bool:

    query = normalize_text(message)
    term = normalize_text(keyword)

    if not term:
        return False

    return f" {term} " in f" {query} "


def load_disease_knowledge() -> dict:
    try:
        with KNOWLEDGE_PATH.open(
            "r",
            encoding="utf-8-sig",
        ) as file:

            data = json.load(file)

        if not isinstance(data.get("diseases"), dict):
            raise ValueError("Invalid disease dataset")

        return data

    except (OSError, ValueError, AttributeError) as error:

        raise KnowledgeServiceError(
            "Disease knowledge could not be loaded"
        ) from error


def retrieve_disease_knowledge(
    message: str,
    language: str = "si",
) -> list[dict]:

    knowledge = load_disease_knowledge()

    diseases = knowledge["diseases"]

    results = []

    for disease_id, disease in diseases.items():

        translations = disease.get(
            "translations",
            {},
        )

        names = [
            value.get("name", "")
            for value in translations.values()
        ]

        aliases = disease.get(
            "aliases",
            [],
        )

        if disease_id == "healthy":
            aliases = []

        keywords = [
            *aliases,
            *names,
            *EXTRA_KEYWORDS.get(disease_id, []),
        ]

        matches = {
            normalize_text(keyword)
            for keyword in keywords
            if contains_keyword(message, keyword)
        }

        if not matches:
            continue

        translated = translations.get(
            language,
        ) or translations.get("en", {})

        results.append({
            "id": disease_id,
            "score": len(matches),
            "category": disease.get("category"),
            "information": translated,
            "references": disease.get(
                "references",
                [],
            ),
        })

    results.sort(
        key=lambda item: item["score"],
        reverse=True,
    )

    return results[:3]


def build_knowledge_context(
    records: list[dict],
) -> str:

    context = [
        {
            "id": item["id"],
            "category": item["category"],
            "information": item["information"],
        }
        for item in records
    ]

    return json.dumps(
        context,
        ensure_ascii=False,
    )


def collect_sources(
    records: list[dict],
) -> list[dict]:

    sources = {}

    for item in records:

        for reference in item.get("references", []):

            url = reference.get("url")
            publisher = reference.get("publisher")

            if not url or not publisher:
                continue

            sources[url] = {
                "publisher": publisher,
                "url": url,
            }

    return list(sources.values())