from pydantic import BaseModel, Field
from typing import Literal, Optional


class FoodEstimateRequest(BaseModel):
    description: str


class FoodPhotoEstimateRequest(BaseModel):
    profile_id: Optional[str] = None
    date: str
    meal_type: str
    description: str
    portion_hint: Optional[str] = None
    amount_eaten: Literal["all", "most", "half", "small_taste"] = "all"
    meal_source: Literal["homemade", "restaurant", "packaged", "buffet"]
    cooking_method: Optional[str] = None
    visible_ingredients: list[str] = Field(default_factory=list)
    hidden_additions: list[str] = Field(default_factory=list)
    packaged_label_details: Optional[str] = None
    photo_count: int = Field(default=0, ge=0, le=6)


class FoodEstimateResponse(BaseModel):
    food_name: str
    calories: int = Field(..., ge=0, le=5000)
    protein_g: float = Field(..., ge=0, le=500)
    carbs_g: float = Field(..., ge=0, le=1000)
    fats_g: float = Field(..., ge=0, le=500)
    fiber_g: Optional[float] = Field(default=None, ge=0, le=250)
    sugar_g: Optional[float] = Field(default=None, ge=0, le=500)
    sodium_mg: Optional[float] = Field(default=None, ge=0, le=20000)
    micronutrients: dict[str, float] = Field(default_factory=dict)
    confidence: Optional[str] = None
    assumptions: list[str] = Field(default_factory=list)
    notes: Optional[str] = None
