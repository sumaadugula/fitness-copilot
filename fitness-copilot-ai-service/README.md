# Fitness Copilot AI Service

This service handles AI-assisted features for the Fitness Copilot project.

It is responsible for:

- coach chat orchestration
- profile-aware planning assistance
- AI-generated workout plans
- text-based food estimation
- photo-assisted food estimation with structured meal context

It runs by default on port `8001`.

## Tech Stack

- FastAPI
- OpenAI Python SDK
- HTTPX
- LangSmith tracing

## Main Endpoints

- `POST /api/chat/`
- `POST /api/chat/estimate-food`
- `POST /api/chat/estimate-food-photo`
- `GET /api/health`

## Environment Variables

Create a `.env` file with:

```env
OPENAI_API_KEY=<your_openai_api_key>
FITNESS_COPILOT_CRUD_SERVICE_BASE_URL=http://127.0.0.1:8000
LANGSMITH_TRACING=false
LANGSMITH_API_KEY=
LANGSMITH_PROJECT=fitness-copilot-ai
```

Minimum required variables:

- `OPENAI_API_KEY`
- `FITNESS_COPILOT_CRUD_SERVICE_BASE_URL`

## Install

```bash
cd /Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-copilot-ai-service
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Run Locally

```bash
cd /Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-copilot-ai-service
source .venv/bin/activate
uvicorn app.main:app --reload --port 8001
```

Health check:

- `GET http://127.0.0.1:8001/api/health`

## Food Estimation

The AI service supports two food-estimation modes:

### Text estimate

Used when only a natural-language meal description is available.

### Photo-assisted estimate

Used when the client sends:

- meal photos
- meal type
- date
- portion hint
- amount eaten
- meal source
- cooking method
- visible ingredients
- hidden additions
- packaged label details

The AI response can include:

- calories
- protein, carbs, fats
- fiber, sugar, sodium
- grouped assumptions and confidence
- flexible micronutrients like vitamins and minerals

## Important Dependency

The photo upload endpoint requires:

- `python-multipart`

This is already listed in [requirements.txt](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-copilot-ai-service/requirements.txt).

## Relevant Files

- app entry: [main.py](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-copilot-ai-service/app/main.py)
- chat routes: [chat_routes.py](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-copilot-ai-service/app/routes/chat_routes.py)
- chat service: [chat_service.py](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-copilot-ai-service/app/services/chat_service.py)
- food schemas: [food.py](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-copilot-ai-service/app/schemas/food.py)

## Notes

- The service expects the core API to be available so it can fetch profile context and save AI-generated plans.
- Food estimates are approximate and improve with better meal context.
- Micronutrient estimates should be treated as directional unless backed by label or ingredient-level detail.
