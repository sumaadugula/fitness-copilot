# Fitness Copilot Streamlit App

This is the earlier Streamlit frontend for the Fitness Copilot project.

It is still useful for:

- quick demos
- comparing Streamlit and Angular UX approaches
- validating backend flows without the Angular client

It runs by default on port `8501`.

## What It Includes

The Streamlit app currently provides:

- dashboard view
- profile creation/loading
- coach chat
- workout plan view
- workout and check-in logging
- food estimation and food logging

The UI has been simplified from a more troubleshooting-heavy version into a cleaner demo flow.

## Environment Variables

Create a `.env` file with:

```env
CRUD_API_BASE_URL=http://127.0.0.1:8000
AI_API_BASE_URL=http://127.0.0.1:8001
```

If not provided, those same localhost defaults are used.

## Install

```bash
cd /Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-streamlit
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Run Locally

```bash
cd /Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-streamlit
source .venv/bin/activate
streamlit run app.py
```

Open:

- `http://localhost:8501`

## Relevant File

- main app: [app.py](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-streamlit/app.py)

## Notes

- This app is best treated as a legacy or alternate frontend now that the Angular version is more feature-rich.
- Some AI and backend flows overlap with the Angular app, but the overall product direction is now centered on `fitness-angular`.
