from typing import Literal

from pydantic import BaseModel, Field, field_validator


ChatLanguage = Literal["en", "si", "ta"]

SuggestedAction = Literal[
    "disease_detection",
    "fertilizer_calculator",
    "volunteer_consultation",
]


class HistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(
        ...,
        min_length=1,
        max_length=600,
    )


class ChatbotRequest(BaseModel):
    message: str = Field(
        ...,
        min_length=1,
        max_length=2000,
    )

    language: ChatLanguage = "si"

    history: list[HistoryMessage] = Field(
        default_factory=list,
        max_length=4,
    )

    @field_validator("message")
    @classmethod
    def validate_message(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Message cannot be empty")

        return value


class KnowledgeSource(BaseModel):
    publisher: str
    url: str


class ChatbotResponse(BaseModel):
    success: bool = True
    message: str
    language: ChatLanguage
    model: str
    source: str = "local_ai"
    knowledge_grounded: bool = False

    sources: list[KnowledgeSource] = Field(
        default_factory=list,
    )

    suggested_action: SuggestedAction | None = None


class ChatbotHealthResponse(BaseModel):
    status: str
    ollama_connected: bool
    model_available: bool
    model: str