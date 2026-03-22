# Fitness Copilot Core API

This service is the main CRUD and business-logic backend for the Fitness Copilot project.

It is responsible for:

- user profile storage
- profile summaries
- nutrition target calculation
- workout plan persistence
- workout logs
- food logs
- check-ins

It runs by default on port `8000`.

## Tech Stack

- FastAPI
- SQLAlchemy
- PostgreSQL
- Pydantic

## Main API Areas

### Profiles

- create profile
- list profiles
- fetch profile
- fetch profile summary
- delete profile and related data

### Nutrition

- calculate calorie and macro targets from a profile

### Workout Plans

- store workout plans
- load latest workout plan
- update exercise completion/progress

### Logs

- workout logs
- food logs
- check-ins

## Environment Variables

Create a `.env` file with at least:

```env
DATABASE_URL=postgresql://<user>:<password>@<host>:<port>/<db_name>
OPENAI_API_KEY=not_used_here_but_present_in_some_local_setups
```

Only `DATABASE_URL` is required by this service code path.

## Install

```bash
cd /Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-copilot
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Run Locally

```bash
cd /Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-copilot
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

Health check:

- `GET http://127.0.0.1:8000/api/health`

## Schema Notes

On startup, the app creates tables and also applies lightweight column additions for newer log fields such as:

- `workout_logs.calories_burned`
- `food_logs.fiber_g`
- `food_logs.sugar_g`
- `food_logs.sodium_mg`
- `food_logs.micronutrients`

This is handled in [main.py](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-copilot/app/main.py).

## Relevant Files

- app entry: [main.py](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-copilot/app/main.py)
- profile routes: [profile_routes.py](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-copilot/app/routes/profile_routes.py)
- log routes: [log_routes.py](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-copilot/app/routes/log_routes.py)
- workout plan routes: [workout_plan_routes.py](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-copilot/app/routes/workout_plan_routes.py)

## Notes

- CORS is currently open to all origins for local development.
- Food logs now support flexible micronutrient JSON storage instead of fixed columns for every vitamin/mineral.
- Profile deletion also removes related workout logs, food logs, check-ins, and workout plans.
