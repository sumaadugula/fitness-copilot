from fastapi import APIRouter
from app.schema.user_profile import UserProfileCreate
from app.schema.nutrition import NutritionPlan
from app.services.nutrition_service import calculate_nutrition_plan

router = APIRouter(prefix="/api/nutrition", tags=["Nutrition"])


@router.post("/calculate", response_model=NutritionPlan)
def get_nutrition_plan(profile: UserProfileCreate):
    return calculate_nutrition_plan(profile)