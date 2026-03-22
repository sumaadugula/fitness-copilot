from pydantic import BaseModel, Field


class AIWorkoutPlanExercise(BaseModel):
    exercise_name: str
    sets: int = Field(..., ge=1, le=20)
    reps: str
    rest_seconds: int = Field(..., ge=0, le=600)
    notes: str = ""


class AIWorkoutPlanDay(BaseModel):
    day_name: str
    focus: str
    exercises: list[AIWorkoutPlanExercise]


class AIWorkoutPlan(BaseModel):
    split: str
    days_per_week: int = Field(..., ge=1, le=7)
    goal: str
    days: list[AIWorkoutPlanDay]
