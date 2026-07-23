from fastapi import APIRouter, HTTPException, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from typing import Literal
import logging

from app.services.llm_service import stream_summary_tokens
from app.config import settings

router = APIRouter(prefix="/api", tags=["Summarize"])
logger = logging.getLogger("quick_summarize.router")

class SummarizeRequest(BaseModel):
    text: str = Field(
        ..., 
        min_length=10, 
        max_length=50000, 
        description="The source text to summarize (10 to 50,000 characters)"
    )
    mode: Literal["concise", "detailed", "bullets"] = Field(
        default="concise", 
        description="The summary style mode: concise, detailed, or bullets"
    )

@router.post(
    "/summarize",
    response_class=StreamingResponse,
    summary="Generate Streaming Summary",
    description="Accepts text and returns a word-by-word streaming AI summary via Server-Sent Events (SSE)."
)
async def summarize_text(payload: SummarizeRequest):
    cleaned_text = payload.text.strip()
    if not cleaned_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Text content cannot be empty or whitespace only."
        )

    logger.info(f"Received summarize request ({len(cleaned_text)} chars, mode={payload.mode})")

    return StreamingResponse(
        stream_summary_tokens(cleaned_text, payload.mode),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no" # Disables buffering in reverse proxies like Nginx
        }
    )

@router.get(
    "/health",
    summary="Health Check Endpoint",
    description="Returns API service health, version info, and current settings."
)
async def health_check():
    has_api_key = bool(settings.openai_api_key and not settings.openai_api_key.startswith("sk-proj-your-api-key"))
    return {
        "status": "healthy",
        "app_name": settings.app_name,
        "version": settings.app_version,
        "environment": settings.environment,
        "model": settings.model_name,
        "llm_mode": "Live OpenAI" if has_api_key else "Demo Stream Fallback"
    }
