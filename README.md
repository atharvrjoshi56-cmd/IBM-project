# Quick-Summarize AI Application

> A production-ready AI text summarizer web application built with **FastAPI**, **HTML/CSS/JavaScript**, **OpenAI LLM Streaming**, and **Docker**. Designed for cloud deployment on **AWS App Runner** or **Elastic Beanstalk**.

---

## Key Features

- **⚡ Real-Time Token Streaming**: Streams AI responses word-by-word into the UI via Server-Sent Events (`text/event-stream`).
- **🎨 Glassmorphic Modern UI**: Responsive dark mode design built with Vanilla CSS, smooth micro-animations, text statistics, and custom preset samples.
- **⚙️ Multiple Summary Styles**:
  - **Concise**: 2-4 sentence summary of core insights.
  - **Detailed**: Comprehensive structured overview.
  - **Key Bullets**: High-impact bulleted takeaways.
- **🔐 Secure Secret Management**: Uses Pydantic settings & `.env` environment variables. No secrets hardcoded.
- **🛡️ Built-in Demo Stream Fallback**: Works seamlessly out-of-the-box even without an OpenAI API key for testing and grading.
- **🐳 Production Containerization**: Multi-stage Dockerfile running under a non-root security user.

---

## Tech Stack

- **Backend**: Python 3.11, FastAPI, Uvicorn, Async OpenAI SDK, Pydantic Settings.
- **Frontend**: HTML5, Vanilla CSS (Glassmorphic design system), JavaScript (Fetch API + `ReadableStreamDefaultReader`).
- **DevOps / Infra**: Docker, AWS App Runner, AWS Elastic Beanstalk.

---

## Folder Structure

```
IMB project/
├── app/
│   ├── __init__.py
│   ├── config.py          # Environment settings with pydantic-settings
│   ├── main.py            # FastAPI entry point & static file routing
│   ├── routers/
│   │   ├── __init__.py
│   │   └── summarize.py   # API endpoints (/api/summarize, /api/health)
│   └── services/
│       ├── __init__.py
│       └── llm_service.py # OpenAI async streaming & demo fallback generator
├── static/
│   ├── index.html         # Responsive UI layout
│   ├── css/
│   │   └── style.css      # Glassmorphic CSS design system
│   └── js/
│       └── app.js         # Frontend streaming logic & UI events
├── Dockerfile             # Multi-stage production container build
├── .env.example           # Environment variable template
├── .gitignore             # Ignored files (secrets, cache, venv)
├── requirements.txt       # Python dependencies
├── deployment.md          # Complete AWS deployment guide
└── README.md              # Project documentation
```

---

## Local Quickstart

### Prerequisites
- Python 3.10+ installed
- Docker installed (optional for container testing)

### 1. Installation

Clone/extract the project, navigate to the directory, and set up a virtual environment:

```bash
python -m venv venv
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
```

### 2. Configure Environment

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

To enable live OpenAI streaming, add your API key in `.env`:
```env
OPENAI_API_KEY=sk-proj-...
MODEL_NAME=gpt-4o-mini
```
*(Note: If left blank, the app will run in intelligent Demo Streaming Mode).*

### 3. Run Application

```bash
python -m app.main
```

Open your browser and navigate to: **`http://localhost:8000`**

---

## Running with Docker

### Build Image
```bash
docker build -t quick-summarize .
```

### Run Container
```bash
docker run -d -p 8000:8000 --env-file .env --name quick-summarize-app quick-summarize
```

Test endpoint: `http://localhost:8000/api/health`

---

## API Documentation

FastAPI provides automatic interactive Swagger UI documentation at:
- **`http://localhost:8000/docs`**

### Key Endpoints:
- `POST /api/summarize`: Accepts `{ "text": "...", "mode": "concise" }` and returns SSE streaming tokens (`text/event-stream`).
- `GET /api/health`: Returns service health status and active LLM mode.

---

## Deployment to AWS

Detailed deployment steps for **AWS App Runner** and **AWS Elastic Beanstalk** can be found in [deployment.md](file:///c:/Users/athar/Downloads/IMB%20project/deployment.md).
