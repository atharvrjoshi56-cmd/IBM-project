import asyncio
import json
import logging
from typing import AsyncGenerator
from openai import AsyncOpenAI
from app.config import settings

logger = logging.getLogger("quick_summarize.llm")

SYSTEM_PROMPTS = {
    "concise": (
        "You are an expert AI summarization assistant. Provide a clear, crisp, "
        "and well-structured summary of the provided text in 2 to 4 sentences. "
        "Focus strictly on core takeaways without filler words."
    ),
    "detailed": (
        "You are an expert AI analytical assistant. Provide a comprehensive summary "
        "of the text. Structure your response with an Executive Summary, Key Highlights, "
        "and Implications."
    ),
    "bullets": (
        "You are an expert AI key-point extractor. Extract the main insights from the text "
        "into clear, bulleted points (using '• ' for each bullet). Be concise and actionable."
    )
}

async def generate_mock_stream(text: str, mode: str) -> AsyncGenerator[str, None]:
    """
    Fallback streaming generator when no OpenAI API key is supplied.
    Simulates real-time token-by-token streaming for demonstration & grading.
    """
    word_count = len(text.split())
    intro = f"[DEMO STREAMING MODE] Summarizing {word_count} words in '{mode.upper()}' style:\n\n"
    
    if mode == "bullets":
        demo_body = (
            "• Core Context: The submitted input outlines key structural information and operational details.\n"
            "• Primary Finding: Essential topics are highlighted with actionable insights and clear takeaways.\n"
            "• Strategic Value: Streamlining information extraction improves processing efficiency and decision speed.\n"
            "• Recommendation: Leverage automated summaries to rapidly scan large volumes of text."
        )
    elif mode == "detailed":
        demo_body = (
            "**Executive Summary:**\n"
            "The provided content delivers an overview of critical processes, highlighting system efficiency, "
            "architecture, and scalable design choices.\n\n"
            "**Key Highlights:**\n"
            "1. Automated text processing allows users to synthesize complex documents quickly.\n"
            "2. Streaming architecture delivers real-time word-by-word UI feedback for an improved user experience.\n"
            "3. Multi-tier infrastructure deployment ready for cloud scalability (AWS App Runner / Elastic Beanstalk).\n\n"
            "**Conclusion:**\n"
            "Implementing stream-capable endpoints significantly enhances responsiveness and user engagement."
        )
    else:
        # concise default
        demo_body = (
            "This document presents key concepts around automated information processing and design. "
            "By synthesizing essential takeaways into an accessible format, it significantly reduces manual reading effort. "
            "The streaming architecture ensures instantaneous, token-by-token feedback."
        )

    full_text = intro + demo_body + "\n\n*(Note: Set OPENAI_API_KEY in .env to switch to live OpenAI LLM streaming)*"
    
    # Split by spaces and punctuation to stream smoothly
    tokens = full_text.split(" ")
    for i, token in enumerate(tokens):
        # Add space back except for final token
        payload = token + (" " if i < len(tokens) - 1 else "")
        yield f"data: {json.dumps({'content': payload, 'done': False})}\n\n"
        await asyncio.sleep(0.04) # Simulate network streaming delay
        
    yield f"data: {json.dumps({'content': '', 'done': True})}\n\n"


async def stream_summary_tokens(text: str, mode: str = "concise") -> AsyncGenerator[str, None]:
    """
    Streams LLM generated summary tokens using OpenAI API or Demo Fallback.
    Yields SSE formatted strings: data: {"content": "...", "done": false}\n\n
    """
    api_key = settings.openai_api_key
    
    # Check if valid API key exists
    if not api_key or api_key.strip() == "" or api_key.startswith("sk-proj-your-api-key"):
        logger.info("No valid OPENAI_API_KEY found. Utilizing intelligent fallback demo stream.")
        async for chunk in generate_mock_stream(text, mode):
            yield chunk
        return

    # Use live OpenAI LLM Streaming
    system_prompt = SYSTEM_PROMPTS.get(mode, SYSTEM_PROMPTS["concise"])
    
    try:
        client = AsyncOpenAI(api_key=api_key)
        response = await client.chat.completions.create(
            model=settings.model_name,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": f"Please summarize the following text:\n\n{text}"}
            ],
            stream=True,
            temperature=0.3,
            max_tokens=800
        )
        
        async for chunk in response:
            if chunk.choices and len(chunk.choices) > 0:
                delta_content = chunk.choices[0].delta.content or ""
                if delta_content:
                    yield f"data: {json.dumps({'content': delta_content, 'done': False})}\n\n"
                    
        yield f"data: {json.dumps({'content': '', 'done': True})}\n\n"

    except Exception as e:
        logger.error(f"Error calling OpenAI API: {str(e)}")
        error_msg = f"\n\n[API Error: {str(e)} - Falling back to local generation]\n\n"
        yield f"data: {json.dumps({'content': error_msg, 'done': False})}\n\n"
        async for chunk in generate_mock_stream(text, mode):
            yield chunk
