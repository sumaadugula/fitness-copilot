from pydantic import BaseModel, Field
from typing import Optional


class WorkoutLogCreate(BaseModel):
    user_id: str
    date: str
    exercise_name: str
    sets_completed: int = Field(..., ge=1, le=20)
    reps_completed: int = Field(..., ge=1, le=100)
    weight_kg: float = Field(..., ge=0, le=500)
    calories_burned: Optional[float] = Field(default=None, ge=0, le=5000)
    difficulty: str
    notes: Optional[str] = None


class WorkoutLog(WorkoutLogCreate):
    id: str


class CheckinCreate(BaseModel):
    user_id: str
    date: str
    weight_kg: float = Field(..., ge=30, le=300)
    waist_cm: Optional[float] = Field(default=None, ge=30, le=300)
    energy_score: int = Field(..., ge=1, le=10)
    sleep_score: int = Field(..., ge=1, le=10)
    adherence_score: int = Field(..., ge=1, le=10)
    notes: Optional[str] = None


class Checkin(CheckinCreate):
    id: str


class FoodLogCreate(BaseModel):
    user_id: str
    date: str
    meal_type: str
    food_name: str
    calories: int = Field(..., ge=0, le=5000)
    protein_g: Optional[float] = Field(default=None, ge=0, le=500)
    carbs_g: Optional[float] = Field(default=None, ge=0, le=1000)
    fats_g: Optional[float] = Field(default=None, ge=0, le=500)
    fiber_g: Optional[float] = Field(default=None, ge=0, le=250)
    sugar_g: Optional[float] = Field(default=None, ge=0, le=500)
    sodium_mg: Optional[float] = Field(default=None, ge=0, le=20000)
    micronutrients: dict[str, float] = Field(default_factory=dict)
    notes: Optional[str] = None


class FoodLog(FoodLogCreate):
    id: str
