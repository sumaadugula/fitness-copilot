import uuid
from sqlalchemy.orm import Session

from app.models.workout_plan import (
    WorkoutPlanModel,
    WorkoutPlanDayModel,
    WorkoutPlanExerciseModel,
)
from app.schema.user_profile import UserProfileCreate
from app.schema.workout_plan import (
    WorkoutPlanCreateRequest,
    WorkoutPlanResponse,
    WorkoutPlanDayResponse,
    WorkoutPlanExerciseResponse,
    WorkoutPlanExerciseProgressUpdate,
)
from app.services.workout_service import generate_workout_plan


def save_generated_plan(db: Session, user_id: str, profile: UserProfileCreate) -> WorkoutPlanModel:
    generated_plan = generate_workout_plan(profile)
    return save_workout_plan(db, WorkoutPlanCreateRequest(
        user_id=user_id,
        split=generated_plan.split,
        days_per_week=generated_plan.days_per_week,
        goal=generated_plan.goal,
        days=generated_plan.workouts,
    ))


def deactivate_existing_plans(db: Session, user_id: str) -> None:
    older_plans = (
        db.query(WorkoutPlanModel)
        .filter(WorkoutPlanModel.user_id == user_id, WorkoutPlanModel.status == "active")
        .all()
    )
    for old_plan in older_plans:
        old_plan.status = "inactive"


def save_workout_plan(db: Session, payload: WorkoutPlanCreateRequest) -> WorkoutPlanModel:
    deactivate_existing_plans(db, payload.user_id)

    plan_model = WorkoutPlanModel(
        id=str(uuid.uuid4()),
        user_id=payload.user_id,
        split=payload.split,
        days_per_week=payload.days_per_week,
        goal=payload.goal,
        status="active",
    )

    db.add(plan_model)
    db.flush()

    for day in payload.days:
        day_model = WorkoutPlanDayModel(
            id=str(uuid.uuid4()),
            plan_id=plan_model.id,
            day_name=day.day_name,
            focus=day.focus,
        )
        db.add(day_model)
        db.flush()

        for exercise in day.exercises:
            exercise_name = getattr(exercise, "exercise_name", None) or getattr(exercise, "name")
            exercise_model = WorkoutPlanExerciseModel(
                id=str(uuid.uuid4()),
                plan_day_id=day_model.id,
                exercise_name=exercise_name,
                sets=exercise.sets,
                reps=exercise.reps,
                rest_seconds=exercise.rest_seconds,
                notes=exercise.notes,
                is_completed=False,
            )
            db.add(exercise_model)

    db.commit()
    db.refresh(plan_model)
    return plan_model


def update_exercise_progress(
    db: Session,
    exercise_id: str,
    payload: WorkoutPlanExerciseProgressUpdate,
) -> WorkoutPlanExerciseModel | None:
    exercise = (
        db.query(WorkoutPlanExerciseModel)
        .filter(WorkoutPlanExerciseModel.id == exercise_id)
        .first()
    )

    if not exercise:
        return None

    exercise.is_completed = payload.is_completed
    exercise.actual_sets = payload.actual_sets
    exercise.actual_reps = payload.actual_reps
    exercise.actual_weight_kg = payload.actual_weight_kg
    exercise.actual_difficulty = payload.actual_difficulty

    if payload.notes is not None:
        exercise.notes = payload.notes

    db.commit()
    db.refresh(exercise)
    return exercise


def plan_to_response(plan: WorkoutPlanModel) -> WorkoutPlanResponse:
    return WorkoutPlanResponse(
        id=plan.id,
        user_id=plan.user_id,
        split=plan.split,
        days_per_week=plan.days_per_week,
        goal=plan.goal,
        status=plan.status,
        days=[
            WorkoutPlanDayResponse(
                id=day.id,
                day_name=day.day_name,
                focus=day.focus,
                exercises=[
                    WorkoutPlanExerciseResponse(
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
                    for exercise in day.exercises
                ]
            )
            for day in plan.days
        ]
    )
