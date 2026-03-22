from fastapi import APIRouter
from app.schema.user_profile import UserProfileCreate
from app.schema.workout import WorkoutPlan
from app.services.workout_service import generate_workout_plan

router = APIRouter(prefix="/api/workouts", tags=["Workouts"])


@router.post("/generate", response_model=WorkoutPlan)
def create_workout_plan(profile: UserProfileCreate):
    return generate_workout_plan(profile)