from __future__ import annotations

import json

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.schemas.chat import ChatRequest, ChatResponse
from app.schemas.food import FoodEstimateRequest, FoodEstimateResponse, FoodPhotoEstimateRequest
from app.services.chat_service import (
    encode_uploaded_food_photo,
    estimate_food_from_structured_inputs,
    estimate_food_from_text,
    handle_chat,
)

router = APIRouter(prefix="/api/chat", tags=["Chat"])


@router.post("/", response_model=ChatResponse)
def chat(payload: ChatRequest):
    try:
        result = handle_chat(
            message=payload.message,
            profile_id=payload.profile_id,
            pending_profile = payload.pending_profile
        )
        return ChatResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/estimate-food", response_model=FoodEstimateResponse)
def estimate_food(payload: FoodEstimateRequest):
    try:
        result = estimate_food_from_text(payload.description)
        return FoodEstimateResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/estimate-food-photo", response_model=FoodEstimateResponse)
async def estimate_food_photo(
    date: str = Form(...),
    meal_type: str = Form(...),
    description: str = Form(...),
    meal_source: str = Form(...),
    amount_eaten: str = Form("all"),
    profile_id: str | None = Form(default=None),
    portion_hint: str | None = Form(default=None),
    cooking_method: str | None = Form(default=None),
    visible_ingredients: str = Form(default="[]"),
    hidden_additions: str = Form(default="[]"),
    packaged_label_details: str | None = Form(default=None),
    photos: list[UploadFile] | None = File(default=None),
):
    try:
        payload = FoodPhotoEstimateRequest(
            profile_id=profile_id,
            date=date,
            meal_type=meal_type,
            description=description,
            portion_hint=portion_hint,
            amount_eaten=amount_eaten,
            meal_source=meal_source,
            cooking_method=cooking_method,
            visible_ingredients=json.loads(visible_ingredients or "[]"),
            hidden_additions=json.loads(hidden_additions or "[]"),
            packaged_label_details=packaged_label_details,
            photo_count=len(photos or []),
        )

        encoded_photos = []
        for photo in photos or []:
            file_bytes = await photo.read()
            content_type = photo.content_type or "image/jpeg"
            encoded_photos.append(encode_uploaded_food_photo(file_bytes, content_type))

        result = estimate_food_from_structured_inputs(payload, encoded_photos)
        return FoodEstimateResponse(**result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
