# Fitness Copilot Monorepo

Fitness Copilot is an AI-powered fitness and nutrition app that helps users create personalized workout plans, estimate meal calories and macros, log daily activity, track calories burned, and monitor progress over time. With built-in coaching, food photo analysis, workout logging, and day-wise history, it brings planning, tracking, and guidance into one smart health companion.

### Key Features

- Your AI-powered fitness and nutrition companion
- Smarter workouts, simpler nutrition, better consistency
- Personalized fitness planning and food tracking in one app
- Train better, eat smarter, track everything
- An intelligent copilot for fitness, food, and progress

### Demo

A demo can be viewed here: [Fitness Copilot Demo](https://drive.google.com/file/d/1AHuHmMcNPrSlbbH6cTI44ovKdpkCy4NY/view)

## What's in this repository?
This repository contains multiple applications that together form a fitness coaching platform.

At a high level, the system includes:

- `fitness-angular`: the current product-style frontend
- `fitness-copilot`: the core CRUD and workout/nutrition API
- `fitness-copilot-ai-service`: the AI orchestration and food-estimation service
- `fitness-streamlit`: an earlier Streamlit frontend kept for comparison and quick demos

## Repository Structure

```text
fcp-apps/
├── fitness-angular/
├── fitness-copilot/
├── fitness-copilot-ai-service/
└── fitness-streamlit/
```

## Architecture

The applications are designed to work together as follows:

1. The frontend sends profile, log, and plan requests to the core API.
2. The frontend sends chat and food-estimation requests to the AI service.
3. The AI service can call the core API when it needs profile context or when it saves AI-generated workout plans.

Default local ports:

- Angular frontend: `4200`
- Streamlit app: `8501`
- Core API: `8000`
- AI service: `8001`

## Current Product Coverage

The Angular app currently supports:

- profile creation, activation, and deletion
- dashboard with food, workout, adherence, and net-calorie tracking
- coach chat backed by the AI service
- workout plan viewing, editing, completion tracking, and next-week generation
- food estimation from text and photo-assisted inputs
- food logging with macros, selected nutrients, and grouped micronutrients
- workout logs, check-ins, and daily history review

## Quick Start

### 1. Start the core API

See [fitness-copilot/README.md](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-copilot/README.md)

### 2. Start the AI service

See [fitness-copilot-ai-service/README.md](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-copilot-ai-service/README.md)

### 3. Start the Angular app

See [fitness-angular/README.md](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-angular/README.md)

### 4. Optional: run the Streamlit app

See [fitness-streamlit/README.md](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-streamlit/README.md)

## Recommended Local Run Order

1. Start PostgreSQL and confirm the database is reachable.
2. Start `fitness-copilot` on port `8000`.
3. Start `fitness-copilot-ai-service` on port `8001`.
4. Start `fitness-angular` on port `4200`.

## Environment Variables

Each sub-application has its own README with its local environment requirements, but the main variables used across the repo are:

- `DATABASE_URL`
- `OPENAI_API_KEY`
- `FITNESS_COPILOT_CRUD_SERVICE_BASE_URL`
- `CRUD_API_BASE_URL`
- `AI_API_BASE_URL`

Do not commit real secrets in `.env` files.

## Notes

- The Angular project currently builds successfully with Node 24. Angular 21 may not support newer Node 25 runtimes cleanly.
- The core API includes lightweight startup-time schema evolution for some newer food and workout log fields.
- The AI food flow supports multipart uploads for photo-based meal estimation, which requires `python-multipart` in the AI service environment.

## GitHub Checklist

Before pushing to GitHub, it is a good idea to:

1. remove any real API keys or private `.env` files
2. add a `.gitignore` that excludes virtual environments, `node_modules`, build output, and IDE folders
3. confirm README commands work on a clean machine
4. decide whether `fitness-streamlit` is still intended as a supported app or only as a legacy demo
