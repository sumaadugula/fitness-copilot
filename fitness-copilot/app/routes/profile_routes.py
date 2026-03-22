import uuid
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session

from app.db.dependencies import get_db
from app.models.user_profile import UserProfileModel
from app.models.logs import WorkoutLogModel, CheckinModel, FoodLogModel
from app.models.workout_plan import WorkoutPlanModel
from app.schema.user_profile import UserProfileCreate, UserProfile
from app.schema.logs import WorkoutLog, Checkin, FoodLog
from app.schema.profile_summary import ProfileSummary

router = APIRouter(prefix="/api/profiles", tags=["Profiles"])


def to_schema(profile_model: UserProfileModel) -> UserProfile:
    equipment = profile_model.equipment.split(",") if profile_model.equipment else []
    limitations = profile_model.limitations.split(",") if profile_model.limitations else []

    return UserProfile(
        id=profile_model.id,
        name=profile_model.name,
        age=profile_model.age,
        gender=profile_model.gender,
        height_cm=profile_model.height_cm,
        weight_kg=profile_model.weight_kg,
        goal=profile_model.goal,
        activity_level=profile_model.activity_level,
        diet_type=profile_model.diet_type,
        training_days_per_week=profile_model.training_days_per_week,
        equipment=equipment,
        limitations=limitations,
    )


def workout_log_to_schema(log: WorkoutLogModel) -> WorkoutLog:
    return WorkoutLog(
        id=log.id,
        user_id=log.user_id,
        date=log.date,
        exercise_name=log.exercise_name,
        sets_completed=log.sets_completed,
        reps_completed=log.reps_completed,
        weight_kg=log.weight_kg,
        calories_burned=log.calories_burned,
        difficulty=log.difficulty,
        notes=log.notes
    )


def checkin_to_schema(item: CheckinModel) -> Checkin:
    return Checkin(
        id=item.id,
        user_id=item.user_id,
        date=item.date,
        weight_kg=item.weight_kg,
        waist_cm=item.waist_cm,
        energy_score=item.energy_score,
        sleep_score=item.sleep_score,
        adherence_score=item.adherence_score,
        notes=item.notes
    )


def food_log_to_schema(item: FoodLogModel) -> FoodLog:
    return FoodLog(
        id=item.id,
        user_id=item.user_id,
        date=item.date,
        meal_type=item.meal_type,
        food_name=item.food_name,
        calories=item.calories,
        protein_g=item.protein_g,
        carbs_g=item.carbs_g,
        fats_g=item.fats_g,
        fiber_g=item.fiber_g,
        sugar_g=item.sugar_g,
        sodium_mg=item.sodium_mg,
        micronutrients=item.micronutrients or {},
        notes=item.notes,
    )


@router.post("/", response_model=UserProfile)
def create_profile(profile: UserProfileCreate, db: Session = Depends(get_db)):
    print(profile)
    new_profile = UserProfileModel(
        id=str(uuid.uuid4()),
        name=profile.name,
        age=profile.age,
        gender=profile.gender,
        height_cm=profile.height_cm,
        weight_kg=profile.weight_kg,
        goal=profile.goal,
        activity_level=profile.activity_level,
        diet_type=profile.diet_type,
        training_days_per_week=profile.training_days_per_week,
        equipment=",".join(profile.equipment),
        limitations=",".join(profile.limitations or [])
    )

    db.add(new_profile)
    db.commit()
    db.refresh(new_profile)

    return to_schema(new_profile)


@router.get("/", response_model=list[UserProfile])
def get_all_profiles(db: Session = Depends(get_db)):
    profiles = db.query(UserProfileModel).all()
    return [to_schema(profile) for profile in profiles]


@router.get("/{profile_id}", response_model=UserProfile)
def get_profile_by_id(profile_id: str, db: Session = Depends(get_db)):
    profile = db.query(UserProfileModel).filter(UserProfileModel.id == profile_id).first()

    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    return to_schema(profile)


@router.get("/{profile_id}/summary", response_model=ProfileSummary)
def get_profile_summary(profile_id: str, db: Session = Depends(get_db)):
    profile = db.query(UserProfileModel).filter(UserProfileModel.id == profile_id).first()

    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    recent_workouts = (
        db.query(WorkoutLogModel)
        .filter(WorkoutLogModel.user_id == profile_id)
        .order_by(WorkoutLogModel.date.desc())
        .limit(10)
        .all()
    )

    recent_checkins = (
        db.query(CheckinModel)
        .filter(CheckinModel.user_id == profile_id)
        .order_by(CheckinModel.date.desc())
        .limit(10)
        .all()
    )

    recent_food_logs = (
        db.query(FoodLogModel)
        .filter(FoodLogModel.user_id == profile_id)
        .order_by(FoodLogModel.date.desc())
        .limit(20)
        .all()
    )

    return ProfileSummary(
        profile=to_schema(profile),
        recent_workouts=[workout_log_to_schema(log) for log in recent_workouts],
        recent_checkins=[checkin_to_schema(item) for item in recent_checkins],
        recent_food_logs=[food_log_to_schema(item) for item in recent_food_logs]
    )


@router.delete("/{profile_id}")
def delete_profile(profile_id: str, db: Session = Depends(get_db)):
    profile = db.query(UserProfileModel).filter(UserProfileModel.id == profile_id).first()

    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    db.query(WorkoutLogModel).filter(WorkoutLogModel.user_id == profile_id).delete()
    db.query(CheckinModel).filter(CheckinModel.user_id == profile_id).delete()
    db.query(FoodLogModel).filter(FoodLogModel.user_id == profile_id).delete()

    plans = db.query(WorkoutPlanModel).filter(WorkoutPlanModel.user_id == profile_id).all()
    for plan in plans:
        db.delete(plan)

    db.delete(profile)
    db.commit()

    return {"success": True, "deleted_profile_id": profile_id}
