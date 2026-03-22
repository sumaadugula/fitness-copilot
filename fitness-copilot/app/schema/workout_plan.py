from pydantic import BaseModel, Field
from typing import List, Optional


class WorkoutPlanExerciseCreate(BaseModel):
    exercise_name: str
    sets: int = Field(..., ge=1, le=20)
    reps: str
    rest_seconds: int = Field(..., ge=0, le=600)
    notes: str = ""


class WorkoutPlanDayCreate(BaseModel):
    day_name: str
    focus: str
    exercises: List[WorkoutPlanExerciseCreate]


class WorkoutPlanCreateRequest(BaseModel):
    user_id: str
    split: str
    days_per_week: int = Field(..., ge=1, le=7)
    goal: str
    days: List[WorkoutPlanDayCreate]


class WorkoutPlanExerciseProgressUpdate(BaseModel):
    is_completed: bool
    actual_sets: Optional[int] = Field(default=None, ge=1, le=20)
    actual_reps: Optional[int] = Field(default=None, ge=1, le=100)
    actual_weight_kg: Optional[float] = Field(default=None, ge=0, le=500)
    actual_difficulty: Optional[str] = None
    notes: Optional[str] = None


class WorkoutPlanExerciseResponse(BaseModel):
    id: str
    exercise_name: str
    sets: int
    reps: str
    rest_seconds: int
    notes: str
    is_completed: bool
    actual_sets: Optional[int] = None
    actual_reps: Optional[int] = None
    actual_weight_kg: Optional[float] = None
    actual_difficulty: Optional[str] = None


class WorkoutPlanDayResponse(BaseModel):
    id: str
    day_name: str
    focus: str
    exercises: List[WorkoutPlanExerciseResponse]


class WorkoutPlanResponse(BaseModel):
    id: str
    user_id: str
    split: str
    days_per_week: int
    goal: str
    status: str
    days: List[WorkoutPlanDayResponse]
