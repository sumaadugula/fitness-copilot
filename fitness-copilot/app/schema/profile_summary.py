from pydantic import BaseModel
from typing import List

from app.schema.user_profile import UserProfile
from app.schema.logs import WorkoutLog, Checkin, FoodLog


class ProfileSummary(BaseModel):
    profile: UserProfile
    recent_workouts: List[WorkoutLog]
    recent_checkins: List[Checkin]
    recent_food_logs: List[FoodLog]
