import uuid
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.dependencies import get_db
from app.models.logs import WorkoutLogModel, CheckinModel, FoodLogModel
from app.schema.logs import WorkoutLogCreate, WorkoutLog, CheckinCreate, Checkin, FoodLogCreate, FoodLog

router = APIRouter(prefix="/api/logs", tags=["Logs"])


@router.post("/workout", response_model=WorkoutLog)
def create_workout_log(payload: WorkoutLogCreate, db: Session = Depends(get_db)):
    new_log = WorkoutLogModel(
        id=str(uuid.uuid4()),
        user_id=payload.user_id,
        date=payload.date,
        exercise_name=payload.exercise_name,
        sets_completed=payload.sets_completed,
        reps_completed=payload.reps_completed,
        weight_kg=payload.weight_kg,
        calories_burned=payload.calories_burned,
        difficulty=payload.difficulty,
        notes=payload.notes
    )

    db.add(new_log)
    db.commit()
    db.refresh(new_log)

    return WorkoutLog(
        id=new_log.id,
        user_id=new_log.user_id,
        date=new_log.date,
        exercise_name=new_log.exercise_name,
        sets_completed=new_log.sets_completed,
        reps_completed=new_log.reps_completed,
        weight_kg=new_log.weight_kg,
        calories_burned=new_log.calories_burned,
        difficulty=new_log.difficulty,
        notes=new_log.notes
    )


@router.get("/workout", response_model=list[WorkoutLog])
def get_workout_logs(user_id: str | None = None, db: Session = Depends(get_db)):
    query = db.query(WorkoutLogModel)

    if user_id:
        query = query.filter(WorkoutLogModel.user_id == user_id)

    logs = query.order_by(WorkoutLogModel.date.desc()).all()

    return [
        WorkoutLog(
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
        for log in logs
    ]


@router.post("/checkin", response_model=Checkin)
def create_checkin(payload: CheckinCreate, db: Session = Depends(get_db)):
    new_checkin = CheckinModel(
        id=str(uuid.uuid4()),
        user_id=payload.user_id,
        date=payload.date,
        weight_kg=payload.weight_kg,
        waist_cm=payload.waist_cm,
        energy_score=payload.energy_score,
        sleep_score=payload.sleep_score,
        adherence_score=payload.adherence_score,
        notes=payload.notes
    )

    db.add(new_checkin)
    db.commit()
    db.refresh(new_checkin)

    return Checkin(
        id=new_checkin.id,
        user_id=new_checkin.user_id,
        date=new_checkin.date,
        weight_kg=new_checkin.weight_kg,
        waist_cm=new_checkin.waist_cm,
        energy_score=new_checkin.energy_score,
        sleep_score=new_checkin.sleep_score,
        adherence_score=new_checkin.adherence_score,
        notes=new_checkin.notes
    )


@router.get("/checkin", response_model=list[Checkin])
def get_checkins(user_id: str | None = None, db: Session = Depends(get_db)):
    query = db.query(CheckinModel)

    if user_id:
        query = query.filter(CheckinModel.user_id == user_id)

    checkins = query.order_by(CheckinModel.date.desc()).all()

    return [
        Checkin(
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
        for item in checkins
    ]


@router.post("/food", response_model=FoodLog)
def create_food_log(payload: FoodLogCreate, db: Session = Depends(get_db)):
    new_food_log = FoodLogModel(
        id=str(uuid.uuid4()),
        user_id=payload.user_id,
        date=payload.date,
        meal_type=payload.meal_type,
        food_name=payload.food_name,
        calories=payload.calories,
        protein_g=payload.protein_g,
        carbs_g=payload.carbs_g,
        fats_g=payload.fats_g,
        fiber_g=payload.fiber_g,
        sugar_g=payload.sugar_g,
        sodium_mg=payload.sodium_mg,
        micronutrients=payload.micronutrients,
        notes=payload.notes,
    )

    db.add(new_food_log)
    db.commit()
    db.refresh(new_food_log)

    return FoodLog(
        id=new_food_log.id,
        user_id=new_food_log.user_id,
        date=new_food_log.date,
        meal_type=new_food_log.meal_type,
        food_name=new_food_log.food_name,
        calories=new_food_log.calories,
        protein_g=new_food_log.protein_g,
        carbs_g=new_food_log.carbs_g,
        fats_g=new_food_log.fats_g,
        fiber_g=new_food_log.fiber_g,
        sugar_g=new_food_log.sugar_g,
        sodium_mg=new_food_log.sodium_mg,
        micronutrients=new_food_log.micronutrients or {},
        notes=new_food_log.notes,
    )


@router.get("/food", response_model=list[FoodLog])
def get_food_logs(user_id: str | None = None, db: Session = Depends(get_db)):
    query = db.query(FoodLogModel)

    if user_id:
        query = query.filter(FoodLogModel.user_id == user_id)

    food_logs = query.order_by(FoodLogModel.date.desc()).all()

    return [
        FoodLog(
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
        for item in food_logs
    ]
