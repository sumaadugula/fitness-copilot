from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from app.routes.profile_routes import router as profile_router
from app.routes.workout_routes import router as workout_router
from app.routes.nutrition_routes import router as nutrition_router
from app.routes.log_routes import router as log_router
from app.db.database import Base, engine
from app.models.workout_plan import WorkoutPlanModel, WorkoutPlanDayModel, WorkoutPlanExerciseModel
from app.routes.workout_plan_routes import router as workout_plan_router
import uvicorn


def ensure_food_log_columns() -> None:
    statements = [
        "ALTER TABLE workout_logs ADD COLUMN IF NOT EXISTS calories_burned DOUBLE PRECISION",
        "ALTER TABLE food_logs ADD COLUMN IF NOT EXISTS fiber_g DOUBLE PRECISION",
        "ALTER TABLE food_logs ADD COLUMN IF NOT EXISTS sugar_g DOUBLE PRECISION",
        "ALTER TABLE food_logs ADD COLUMN IF NOT EXISTS sodium_mg DOUBLE PRECISION",
        "ALTER TABLE food_logs ADD COLUMN IF NOT EXISTS micronutrients JSONB",
    ]

    with engine.begin() as connection:
        for statement in statements:
            connection.execute(text(statement))


Base.metadata.create_all(bind=engine)
ensure_food_log_columns()
app = FastAPI(title="Fitness Copilot API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(profile_router)
app.include_router(workout_router)
app.include_router(nutrition_router)
app.include_router(log_router)
app.include_router(workout_plan_router)

@app.get("/api/health")
def health_check():
    return {
        "success": True,
        "message": "Fitness Copilot backend is running"
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000)
