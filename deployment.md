# AWS Deployment Guide - Quick-Summarize AI Application

This guide provides step-by-step instructions for deploying the **Quick-Summarize** FastAPI application to AWS using either **AWS App Runner** (recommended for modern containers) or **AWS Elastic Beanstalk**.

---

## Architecture Overview

```
                      +----------------------------------+
                      |         AWS Cloud Router         |
                      |   (HTTPS / Domain SSL Endpoint)  |
                      +----------------------------------+
                                       |
                                       v
                      +----------------------------------+
                      |      AWS App Runner / EB         |
                      |  Docker Container (Port 8000)    |
                      |  FastAPI + SSE Streaming Engine  |
                      +----------------------------------+
                                       |
                                       v
                      +----------------------------------+
                      |        OpenAI LLM API            |
                      |  (sk-proj-*** Environment Key)  |
                      +----------------------------------+
```

---

## Option 1: Deploying to AWS App Runner (Recommended)

AWS App Runner is a fully managed container deployment service that automatically builds, deploys, and scales containerized web applications.

### Step 1: Push Container to AWS ECR (Elastic Container Registry)

1. **Log in to AWS CLI**:
   ```bash
   aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com
   ```

2. **Create an ECR Repository**:
   ```bash
   aws ecr create-repository --repository-name quick-summarize --region us-east-1
   ```

3. **Build & Tag the Docker Image**:
   ```bash
   docker build -t quick-summarize .
   docker tag quick-summarize:latest <AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/quick-summarize:latest
   ```

4. **Push Image to ECR**:
   ```bash
   docker push <AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/quick-summarize:latest
   ```

### Step 2: Create App Runner Service

1. Navigate to the **AWS App Runner Console** and click **Create Service**.
2. **Source Repository**: Select **Container Registry** -> **Amazon ECR**.
3. **Container Image URI**: Choose `quick-summarize:latest`.
4. **Deployment Trigger**: Select **Automatic** (deploys new versions when updated images are pushed).

### Step 3: Configure Service Settings

- **Service Name**: `quick-summarize-app`
- **CPU & Memory**: `1 vCPU / 2 GB RAM`
- **Port**: `8000`
- **Environment Variables**:
  - `OPENAI_API_KEY`: `sk-proj-your-live-openai-key` (or reference an AWS Secrets Manager ARN)
  - `MODEL_NAME`: `gpt-4o-mini`
  - `ENVIRONMENT`: `production`

### Step 4: Configure Health Check

- **Protocol**: `HTTP`
- **Path**: `/api/health`
- **Interval**: `10 seconds`
- **Timeout**: `5 seconds`

Click **Create & Deploy**. App Runner will output a secure HTTPS endpoint (e.g., `https://xyz123.us-east-1.awsapprunner.com`).

---

## Option 2: Deploying to AWS Elastic Beanstalk (Docker Platform)

AWS Elastic Beanstalk provisions Load Balancers, Auto-Scaling Groups, and EC2 instances automatically.

### Prerequisites

1. Install the Elastic Beanstalk CLI (`eb`):
   ```bash
   pip install awsebcli
   ```

### Step 1: Initialize Elastic Beanstalk

Run inside the project root directory:

```bash
eb init -p docker quick-summarize-app --region us-east-1
```

### Step 2: Create Environment and Deploy

```bash
eb create quick-summarize-env --single-node
```

### Step 3: Set Environment Variables (Secrets)

Pass your secret API key safely to the running Elastic Beanstalk container:

```bash
eb setenv OPENAI_API_KEY=sk-proj-your-api-key-here MODEL_NAME=gpt-4o-mini ENVIRONMENT=production
```

### Step 4: Open Application

```bash
eb open
```

---

## Security & Environment Variable Best Practices

> [!IMPORTANT]
> - **Never check `.env` into git repositories.** The `.gitignore` file excludes `.env`.
> - **Use AWS Secrets Manager / Parameter Store** for production deployments to dynamically pass `OPENAI_API_KEY` into AWS App Runner or Elastic Beanstalk container tasks without hardcoding secrets anywhere in build artifacts.
> - **Disable CORS wildcard in production**: In `app/main.py`, replace `allow_origins=["*"]` with your specific domain name (e.g. `https://yourdomain.com`).
