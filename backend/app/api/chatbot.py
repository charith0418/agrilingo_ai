import logging

from fastapi import APIRouter, HTTPException

from app.schemas.chatbot import (
    ChatbotRequest,
    ChatbotResponse,
    ChatbotHealthResponse,
)

from app.services.ollama_service import (
    OllamaServiceError,
    check_ollama_health,
)

from app.services.knowledge_service import (
    KnowledgeServiceError,
)

from app.services.chatbot_service import (
    process_chat,
)


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/chatbot",
    tags=["Agricultural AI Chatbot"],
)


@router.get(
    "/health",
    response_model=ChatbotHealthResponse,
)
def chatbot_health():
    return check_ollama_health()


@router.post(
    "/chat",
    response_model=ChatbotResponse,
)
def chat_with_ai(
    request: ChatbotRequest,
):

    try:
        return process_chat(request)

    except (
        OllamaServiceError,
        KnowledgeServiceError,
    ) as error:

        logger.warning(
            "Chatbot service error: %s",
            error,
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "Agricultural AI assistant is "
                "temporarily unavailable."
            ),
        ) from error