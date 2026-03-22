from pydantic import BaseModel
from typing import List


class Exercise(BaseModel):
    name: str
    sets: int
    reps: str
    rest_seconds: int
    notes: str


class WorkoutDay(BaseModel):
    day_name: str
    focus: str
    exercises: List[Exercise]


class WorkoutPlan(BaseModel):
    split: str
    days_per_week: int
    goal: str
    equipment: List[str]
    workouts: List[WorkoutDay]