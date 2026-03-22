from pydantic import BaseModel, Field
from typing import List, Optional, Literal


class UserProfileCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=50)
    age: int = Field(..., ge=15, le=80)
    gender: str
    height_cm: float = Field(..., ge=100, le=250)
    weight_kg: float = Field(..., ge=30, le=300)
    goal: Literal["lose_fat", "gain_muscle", "maintain"]
    activity_level: Literal["low", "moderate", "high"]
    diet_type: Literal["veg", "non_veg", "vegan"]
    training_days_per_week: int = Field(..., ge=2, le=6)
    equipment: List[str]
    limitations: Optional[List[str]] = []


class UserProfile(UserProfileCreate):
    id: str