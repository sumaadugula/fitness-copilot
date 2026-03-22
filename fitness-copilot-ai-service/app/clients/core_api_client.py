import os
from dotenv import load_dotenv
import httpx

load_dotenv()

FITNESS_COPILOT_CRUD_SERVICE_BASE_URL = os.getenv("FITNESS_COPILOT_CRUD_SERVICE_BASE_URL", "http://127.0.0.1:8000")

def get_profile_summary(profile_id: str):
    url = f"{FITNESS_COPILOT_CRUD_SERVICE_BASE_URL}/api/profiles/{profile_id}/summary"
    response = httpx.get(url, timeout=20.0)

    if response.status_code == 404:
        return None

    response.raise_for_status()
    return response.json()


def generate_workout_plan(profile: dict):
    profile_payload = dict(profile)
    profile_payload.pop("id", None)

    url = f"{FITNESS_COPILOT_CRUD_SERVICE_BASE_URL}/api/workouts/generate"
    response = httpx.post(url, json=profile_payload, timeout=20.0)
    response.raise_for_status()
    return response.json()

def create_profile(profile: dict):
    profile_payload = dict(profile)
    profile_payload.pop("id", None)

    url = f"{FITNESS_COPILOT_CRUD_SERVICE_BASE_URL}/api/profiles/"
    response = httpx.post(url, json=profile_payload, timeout=60.0)
    response.raise_for_status()
    return response.json()

def create_workout_log(workout_log: dict):
    url = f"{FITNESS_COPILOT_CRUD_SERVICE_BASE_URL}/api/logs/workout"
    response = httpx.post(url, json=workout_log, timeout=60.0)
    response.raise_for_status()
    return response.json()


def save_workout_plan(workout_plan: dict):
    url = f"{FITNESS_COPILOT_CRUD_SERVICE_BASE_URL}/api/plans/"
    response = httpx.post(url, json=workout_plan, timeout=60.0)
    response.raise_for_status()
    return response.json()

def calculate_nutrition(profile: dict):
    profile_payload = dict(profile)
    profile_payload.pop("id", None)

    url = f"{FITNESS_COPILOT_CRUD_SERVICE_BASE_URL}/api/nutrition/calculate"
    response = httpx.post(url, json=profile_payload, timeout=20.0)
    response.raise_for_status()
    return response.json()
