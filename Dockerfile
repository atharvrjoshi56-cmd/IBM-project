# ==============================================================================
# Production-Optimized Dockerfile for Quick-Summarize FastAPI Application
# Multi-stage lightweight python build with non-root security user
# ==============================================================================

# Stage 1: Build stage
FROM python:3.11-slim as builder

WORKDIR /build

# Install security updates & build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Copy dependency list and install into a virtual environment
COPY requirements.txt .
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
RUN pip install --no-cache-dir -r requirements.txt


# Stage 2: Final Runtime stage
FROM python:3.11-slim as runner

LABEL maintainer="Quick-Summarize Engineering <support@example.com>"
LABEL description="FastAPI LLM Text Summarization Utility Container"

# Environmental variables for Python optimization
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/opt/venv/bin:$PATH" \
    PORT=8000

WORKDIR /app

# Copy virtualenv from builder
COPY --from=builder /opt/venv /opt/venv

# Create dedicated non-root security user
RUN groupadd -g 1001 appgroup && \
    useradd -u 1001 -g appgroup -s /bin/sh -m appuser

# Copy application source code & static frontend assets
COPY app/ /app/app/
COPY static/ /app/static/

# Set file permissions for non-root execution
RUN chown -R appuser:appgroup /app

# Switch to non-root user
USER appuser

# Expose default port
EXPOSE 8000

# Health check directive
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/api/health')" || exit 1

# Launch production server with Uvicorn worker
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2"]
