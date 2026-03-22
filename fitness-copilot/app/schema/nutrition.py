from pydantic import BaseModel
from typing import List


class NutritionPlan(BaseModel):
    goal: str
    maintenance_calories: int
    target_calories: int
    protein_g: int
    fats_g: int
    carbs_g: int
    guidance: List[str]