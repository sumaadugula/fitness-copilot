from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.dependencies import get_db
from app.models.user_profile import UserProfileModel
from app.models.workout_plan import WorkoutPlanModel
from app.schema.user_profile import UserProfileCreate
from app.schema.workout_plan import (
    WorkoutPlanCreateRequest,
    WorkoutPlanExerciseResponse,
    WorkoutPlanExerciseProgressUpdate,
    WorkoutPlanResponse,
)
from app.services.workout_plan_service import (
    plan_to_response,
    save_generated_plan,
    save_workout_plan,
    update_exercise_progress,
)

router = APIRouter(prefix="/api/plans", tags=["Workout Plans"])


def user_model_to_profile_create(user: UserProfileModel) -> UserProfileCreate:
    equipment = user.equipment.split(",") if user.equipment else []
    limitations = user.limitations.split(",") if user.limitations else []

    return UserProfileCreate(
        name=user.name,
        age=user.age,
        gender=user.gender,
        height_cm=user.height_cm,
        weight_kg=user.weight_kg,
        goal=user.goal,
        activity_level=user.activity_level,
        diet_type=user.diet_type,
        training_days_per_week=user.training_days_per_week,
        equipment=equipment,
        limitations=limitations,
    )


@router.post("/generate-and-save/{user_id}", response_model=WorkoutPlanResponse)
def generate_and_save_plan(user_id: str, db: Session = Depends(get_db)):
    user = db.query(UserProfileModel).filter(UserProfileModel.id == user_id).first()

    if not user:
        raise HTTPException(status_code=404, detail="User profile not found")

    profile = user_model_to_profile_create(user)
    saved_plan = save_generated_plan(db, user_id, profile)

    fresh_plan = (
        db.query(WorkoutPlanModel)
        .filter(WorkoutPlanModel.id == saved_plan.id)
        .first()
    )

    return plan_to_response(fresh_plan)


@router.post("/", response_model=WorkoutPlanResponse)
def create_plan(payload: WorkoutPlanCreateRequest, db: Session = Depends(get_db)):
    saved_plan = save_workout_plan(db, payload)

    fresh_plan = (
        db.query(WorkoutPlanModel)
        .filter(WorkoutPlanModel.id == saved_plan.id)
        .first()
    )

    return plan_to_response(fresh_plan)


@router.get("/user/{user_id}/latest", response_model=WorkoutPlanResponse)
def get_latest_plan(user_id: str, db: Session = Depends(get_db)):
    plan = (
        db.query(WorkoutPlanModel)
        .filter(WorkoutPlanModel.user_id == user_id)
        .order_by(WorkoutPlanModel.id.desc())
        .first()
    )

    if not plan:
        raise HTTPException(status_code=404, detail="No workout plan found")

    return plan_to_response(plan)


@router.put("/exercises/{exercise_id}", response_model=WorkoutPlanExerciseResponse)
def update_plan_exercise(
    exercise_id: str,
    payload: WorkoutPlanExerciseProgressUpdate,
    db: Session = Depends(get_db),
):
    exercise = update_exercise_progress(db, exercise_id, payload)

    if not exercise:
        raise HTTPException(status_code=404, detail="Exercise not found")

    return WorkoutPlanExerciseResponse(
        id=exercise.id,
        exercise_name=exercise.exercise_name,
        sets=exercise.sets,
        reps=exercise.reps,
        rest_seconds=exercise.rest_seconds,
        notes=exercise.notes or "",
        is_completed=exercise.is_completed,
        actual_sets=exercise.actual_sets,
        actual_reps=exercise.actual_reps,
        actual_weight_kg=exercise.actual_weight_kg,
        actual_difficulty=exercise.actual_difficulty,
    )
