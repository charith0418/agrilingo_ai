from app.schemas.chatbot import (
    ChatbotRequest,
    ChatbotResponse,
)

from app.services.ollama_service import (
    OLLAMA_MODEL,
    generate_agricultural_response,
)

from app.services.knowledge_service import (
    normalize_text,
    contains_keyword,
    retrieve_disease_knowledge,
    build_knowledge_context,
    collect_sources,
)


GREETINGS = {
    "hi",
    "hii",
    "hiii",
    "hello",
    "hey",
    "good morning",
    "good evening",
    "ආයුබෝවන්",
    "සුබ උදෑසනක්",
    "සුබ සන්ධ්‍යාවක්",
    "வணக்கம்",
    "காலை வணக்கம்",
}


FERTILIZER_KEYWORDS = [
    "fertilizer",
    "fertilizers",
    "fertiliser",
    "fertilisers",
    "urea",
    "tsp",
    "mop",
    "npk",
    "පොහොර",
    "යූරියා",
    "உரம்",
    "உரங்கள்",
    "யூரியா",
]


QUANTITY_KEYWORDS = [
    "how much",
    "quantity",
    "amount",
    "kg",
    "kilograms",
    "kilogram",
    "කොපමණ",
    "ප්‍රමාණය",
    "කීයක්",
    "කිලෝ",
    "කිලෝග්‍රෑම්",
    "எவ்வளவு",
    "அளவு",
    "கிலோ",
]


SCHEDULE_KEYWORDS = [
    "application schedule",
    "application rate",
    "dosage",
    "fertilizer schedule",
    "fertilizer rate",
    "පොහොර කාලසටහන",
    "යෙදිය යුතු ප්‍රමාණය",
    "පොහොර යෙදීමේ කාලසටහන",
    "உர அட்டவணை",
    "உரத்தின் அளவு",
]


FERTILIZER_GUIDANCE = {
    "en": (
        "To calculate the fertilizer quantity and application "
        "schedule for your paddy field, please use our "
        "Fertilizer Calculator.\n\n"
        "Enter your field area, cultivation zone, irrigation "
        "method, crop duration and planting date.\n\n"
        "The calculator provides a general published "
        "fertilizer schedule, not a field-specific "
        "soil-test recommendation."
    ),

    "si": (
        "ඔබේ වී වගාවට අවශ්‍ය පොහොර ප්‍රමාණය සහ "
        "පොහොර යෙදීමේ කාලසටහන ලබාගැනීම සඳහා "
        "අපගේ පොහොර ගණකය භාවිතා කරන්න.\n\n"
        "කුඹුරේ ප්‍රමාණය, වගා කලාපය, ජල සැපයුම් ක්‍රමය, "
        "වගා කාලය සහ වගාව ආරම්භ කළ දිනය ඇතුළත් කරන්න.\n\n"
        "මෙය සාමාන්‍ය ප්‍රකාශිත පොහොර වගුවක් මත "
        "පදනම් වූ ගණනය කිරීමකි. ඔබේ කුඹුරටම "
        "සකස් කළ පාංශු පරීක්ෂණ නිර්දේශයක් නොවේ."
    ),

    "ta": (
        "உங்கள் நெல் வயலுக்குத் தேவையான உரத்தின் அளவு "
        "மற்றும் பயன்பாட்டு அட்டவணையை அறிய எங்கள் "
        "உரக் கணிப்பானைப் பயன்படுத்தவும்.\n\n"
        "வயல் பரப்பு, பிரதேசம், நீர்ப்பாசன முறை, "
        "பயிர்க் காலம் மற்றும் நடவு தேதியை உள்ளிடவும்.\n\n"
        "இது பொதுவான வெளியிடப்பட்ட உர அட்டவணையை "
        "அடிப்படையாகக் கொண்ட கணக்கீடு. உங்கள் "
        "வயலுக்கான மண் பரிசோதனைப் பரிந்துரை அல்ல."
    ),
}


GREETING_MESSAGES = {
    "en": (
        "Hello! I am GoviSaviyaAI, your agricultural "
        "AI assistant.\n\n"
        "You can ask me about crop diseases, fertilizers, "
        "pest management, irrigation, soil management, "
        "organic farming and other agricultural topics.\n\n"
        "How can I help you today?"
    ),

    "si": (
        "ආයුබෝවන්! මම GoviSaviyaAI, "
        "ඔබේ කෘෂිකාර්මික AI සහායකයා.\n\n"
        "වගා රෝග, පොහොර, පළිබෝධ පාලනය, ජල කළමනාකරණය, "
        "පාංශු කළමනාකරණය, කාබනික වගාව සහ අනෙකුත් "
        "කෘෂිකාර්මික ගැටලු පිළිබඳව මගෙන් විමසන්න පුළුවන්.\n\n"
        "අද ඔබට මගෙන් අවශ්‍ය සහාය කුමක්ද?"
    ),

    "ta": (
        "வணக்கம்! நான் GoviSaviyaAI, "
        "உங்கள் விவசாய AI உதவியாளர்.\n\n"
        "பயிர் நோய்கள், உரங்கள், பூச்சி மேலாண்மை, "
        "நீர்ப்பாசனம், மண் மேலாண்மை, இயற்கை விவசாயம் "
        "மற்றும் பிற விவசாயத் தலைப்புகள் பற்றி கேட்கலாம்.\n\n"
        "இன்று உங்களுக்கு எவ்வாறு உதவலாம்?"
    ),
}


AI_DISCLAIMERS = {
    "en": (
        "This is general AI-generated guidance, "
        "not an officially verified agricultural recommendation."
    ),

    "si": (
        "මෙය AI මඟින් ලබාදෙන සාමාන්‍ය කෘෂිකාර්මික "
        "උපදෙසකි. නිල වශයෙන් තහවුරු කළ නිර්දේශයක් නොවේ."
    ),

    "ta": (
        "இது AI வழங்கும் பொதுவான விவசாய வழிகாட்டல். "
        "அதிகாரப்பூர்வமாக உறுதிப்படுத்தப்பட்ட "
        "விவசாயப் பரிந்துரை அல்ல."
    ),
}


def matches_keywords(
    message: str,
    keywords: list[str],
) -> bool:

    return any(
        contains_keyword(message, keyword)
        for keyword in keywords
    )


def process_chat(
    request: ChatbotRequest,
) -> ChatbotResponse:

    message = request.message.strip()
    language = request.language

    history = [
        item.model_dump()
        for item in request.history
    ]

    normalized = normalize_text(message)

    if normalized in {
        normalize_text(item)
        for item in GREETINGS
    }:

        return ChatbotResponse(
            success=True,
            message=GREETING_MESSAGES[language],
            language=language,
            model=OLLAMA_MODEL,
            source="system",
            knowledge_grounded=False,
            sources=[],
            suggested_action=None,
        )

    fertilizer_question = matches_keywords(
        message,
        FERTILIZER_KEYWORDS,
    )

    quantity_question = matches_keywords(
        message,
        QUANTITY_KEYWORDS,
    )

    schedule_question = matches_keywords(
        message,
        SCHEDULE_KEYWORDS,
    )

    if fertilizer_question and (
        quantity_question or schedule_question
    ):

        return ChatbotResponse(
            success=True,
            message=FERTILIZER_GUIDANCE[language],
            language=language,
            model=OLLAMA_MODEL,
            source="calculator_redirect",
            knowledge_grounded=False,
            sources=[],
            suggested_action="fertilizer_calculator",
        )

    records = retrieve_disease_knowledge(
        message=message,
        language=language,
    )

    if records:

        context = build_knowledge_context(
            records,
        )

        sources = collect_sources(
            records,
        )

        answer = generate_agricultural_response(
            message=message,
            language=language,
            knowledge_context=context,
            history=history,
        )

        return ChatbotResponse(
            success=True,
            message=answer,
            language=language,
            model=OLLAMA_MODEL,
            source="local_rag",
            knowledge_grounded=True,
            sources=sources,
            suggested_action="disease_detection",
        )

    answer = generate_agricultural_response(
        message=message,
        language=language,
        history=history,
    )

    disclaimer = AI_DISCLAIMERS[language]

    if disclaimer not in answer:
        answer = f"{answer}\n\n{disclaimer}"

    return ChatbotResponse(
        success=True,
        message=answer,
        language=language,
        model=OLLAMA_MODEL,
        source="local_ai",
        knowledge_grounded=False,
        sources=[],
        suggested_action=None,
    )