import base64
import json
import logging
from typing import Any, Dict, List, Optional
from langsmith import traceable

# Configure logger
logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)

from app.clients.core_api_client import (
    get_profile_summary,
    create_profile,
    create_workout_log,
    save_workout_plan,
    calculate_nutrition,
)
from app.services.open_ai_client import client
from app.services.tool_definitions import get_tools
from app.schemas.workout_plan import AIWorkoutPlan
from app.schemas.food import FoodEstimateResponse, FoodPhotoEstimateRequest

MODEL_NAME = "gpt-5-mini"
REQUIRED_PROFILE_FIELDS = [
    "name",
    "age",
    "gender",
    "height_cm",
    "weight_kg",
    "goal",
    "activity_level",
    "diet_type",
    "training_days_per_week",
    "equipment",
]

WORKOUT_PLAN_KEYWORDS = [
    "workout plan",
    "training plan",
    "gym plan",
    "weekly plan",
    "exercise plan",
    "program",
    "routine",
    "split",
]

NUTRITION_KEYWORDS = [
    "nutrition",
    "diet",
    "calories",
    "calorie",
    "macros",
    "protein",
    "carbs",
    "fats",
    "meal plan",
]

def merge_profiles(existing: dict | None, new_data: dict | None) -> dict:
    merged = dict(existing or {})
    for key, value in (new_data or {}).items():
        if value is not None:
            merged[key] = value
    return merged


def get_missing_profile_fields(profile: dict) -> list[str]:
    missing = []

    for field in REQUIRED_PROFILE_FIELDS:
        value = profile.get(field)

        if value is None:
            missing.append(field)
        elif isinstance(value, str) and not value.strip():
            missing.append(field)
        elif isinstance(value, list) and len(value) == 0:
            missing.append(field)

    return missing


def is_workout_plan_request(message: str) -> bool:
    text = (message or "").lower()
    asks_for_plan = any(keyword in text for keyword in WORKOUT_PLAN_KEYWORDS)
    workout_context = any(word in text for word in ["workout", "training", "gym", "exercise"])
    planning_context = any(word in text for word in ["plan", "routine", "program", "split", "schedule"])
    return asks_for_plan or (workout_context and planning_context)


def is_nutrition_request(message: str) -> bool:
    text = (message or "").lower()
    return any(keyword in text for keyword in NUTRITION_KEYWORDS)

@traceable(name="run_tool", run_type="chain")
def run_tool(tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    logger.info(f"Running tool: {tool_name} with arguments: {arguments}")
    if tool_name == "get_profile_summary":
        result = get_profile_summary(arguments["profile_id"])
        logger.info(f"Result from get_profile_summary: {result}")
        return {
            "tool_name": tool_name,
            "result": result
        }

    if tool_name == "create_profile":
        result = create_profile(arguments["profile"])
        logger.info(f"Result from create_profile: {result}")
        return {
            "tool_name": tool_name,
            "result": result
        }

    if tool_name == "generate_workout_plan":
        result = generate_workout_plan(arguments["profile"])
        logger.info(f"Result from generate_workout_plan: {result}")
        return {
            "tool_name": tool_name,
            "result": result
        }

    if tool_name == "calculate_nutrition":
        result = calculate_nutrition(arguments["profile"])
        logger.info(f"Result from calculate_nutrition: {result}")
        return {
            "tool_name": tool_name,
            "result": result
        }

    if tool_name == "create_workout_log":
        result = create_workout_log(arguments["workout_log"])
        logger.info(f"Result from create_workout_log: {result}")
        return {
            "tool_name": tool_name,
            "result": result
        }

    if tool_name == "generate_and_save_ai_workout_plan":
        result = generate_and_save_ai_workout_plan(
            profile_id=arguments["profile_id"],
            request_context=arguments.get("request_context"),
        )
        logger.info(f"Result from generate_and_save_ai_workout_plan: {result}")
        return {
            "tool_name": tool_name,
            "result": result
        }

    logger.error(f"Unknown tool: {tool_name}")
    raise ValueError(f"Unknown tool: {tool_name}")


def extract_function_calls(response) -> List[Dict[str, Any]]:
    calls = []
    logger.info(f"Extracting function calls from response: {response}")
    for item in response.output:
        if getattr(item, "type", None) == "function_call":
            args = item.arguments
            if isinstance(args, str):
                args = json.loads(args)

            calls.append({
                "call_id": item.call_id,
                "name": item.name,
                "arguments": args
            })
    logger.info(f"Extracted function calls: {calls}")
    return calls

def extract_profile_fields(message: str) -> Dict[str, Any]:
    system_prompt = """
Extract only fitness profile fields explicitly present in the user's message.

Return valid JSON only.

Allowed keys:
- name
- age
- gender
- height_cm
- weight_kg
- goal
- activity_level
- diet_type
- training_days_per_week
- equipment
- limitations

Rules:
- Do not guess missing values.
- equipment and limitations must be arrays if present.
- Use only these enum values:
  - goal: lose_fat, gain_muscle, maintain
  - activity_level: low, moderate, high
  - diet_type: veg, non_veg, vegan
  - gender: female, male
"""

    response = client.responses.create(
        model=MODEL_NAME,
        input=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": message}
        ]
    )

    text = response.output_text.strip()

    try:
        return json.loads(text) if text else {}
    except Exception:
        return {}

@traceable(name="format_final_answer")
def format_final_answer(user_message: str, tool_results: List[Dict[str, Any]]) -> str:
    logger.info(f"Formatting final answer for user_message: {user_message} with tool_results: {tool_results}")
    formatter_system_prompt = """
You are a fitness copilot assistant.

Write the final user-facing answer based only on the provided tool results.

Rules:
- Write a clean, natural, user-facing response.
- Never mention tools, function names, JSON, internal steps, or tool-call syntax.
- Never include raw JSON.
- Be concise and beginner-friendly.
- If a profile was created, clearly confirm that it was created.
- If a workout log was saved, clearly confirm that it was saved.
- If workout or nutrition results exist, summarize them clearly.
- If a workout plan was created, summarize the split and highlight the workout days.
- Do not invent details beyond the tool results.
"""

    formatter_user_prompt = f"""
User request:
{user_message}

Tool results:
{json.dumps(tool_results, indent=2)}

Write the final answer for the user.
"""

    response = client.responses.create(
        model=MODEL_NAME,
        input=[
            {"role": "system", "content": formatter_system_prompt},
            {"role": "user", "content": formatter_user_prompt}
        ]
    )

    logger.info(f"Final answer generated: {response.output_text.strip()}")
    return response.output_text.strip()


def extract_created_profile_id(tool_results: List[Dict[str, Any]]) -> Optional[str]:
    logger.info(f"Extracting created profile id from tool_results: {tool_results}")
    for item in tool_results:
        if item.get("tool_name") == "create_profile":
            result = item.get("result", {})
            if result and result.get("id"):
                logger.info(f"Created profile id found: {result['id']}")
                return result["id"]
    return None


def generate_ai_workout_plan_from_context(
    profile_summary: Dict[str, Any],
    request_context: str | None = None,
) -> AIWorkoutPlan:
    generator_system_prompt = """
You are an expert fitness coach creating a personalized workout plan.

Return valid JSON only with this exact structure:
{
  "split": "string",
  "days_per_week": 3,
  "goal": "lose_fat | gain_muscle | maintain",
  "days": [
    {
      "day_name": "Day 1",
      "focus": "string",
      "exercises": [
        {
          "exercise_name": "string",
          "sets": 3,
          "reps": "8-12",
          "rest_seconds": 90,
          "notes": "string"
        }
      ]
    }
  ]
}

Rules:
- Use the profile's training_days_per_week as days_per_week.
- Respect goal, equipment, limitations, and recent workout context.
- Prefer practical beginner-friendly programming unless the context clearly supports more complexity.
- Choose exercises the user can realistically perform with their available equipment.
- Include cardio or conditioning work when it fits the user's goal, especially for fat loss, general fitness, or when the request mentions conditioning/cardio.
- Cardio blocks can be represented as normal exercises with sets=1 and reps like "12-20 min" or "8 rounds".
- Avoid medical advice.
- Each day should have 4 to 6 exercises.
- Keep notes short and useful.
- Output JSON only.
"""

    generator_user_prompt = json.dumps(
        {
            "profile_summary": profile_summary,
            "request_context": request_context or "",
        },
        indent=2,
    )

    last_error = None
    for _ in range(2):
        response = client.responses.create(
            model=MODEL_NAME,
            input=[
                {"role": "system", "content": generator_system_prompt},
                {"role": "user", "content": generator_user_prompt},
            ],
        )

        raw_text = response.output_text.strip()
        try:
            parsed = json.loads(raw_text)
            return AIWorkoutPlan.model_validate(parsed)
        except Exception as exc:
            last_error = exc
            logger.warning(f"Failed to parse AI workout plan response: {raw_text}")

    raise ValueError(f"Unable to generate a valid workout plan: {last_error}")


def estimate_food_from_text(description: str) -> Dict[str, Any]:
    system_prompt = """
You estimate meal nutrition from natural language descriptions.

Return valid JSON only with this exact structure:
{
  "food_name": "short meal name",
  "calories": 650,
  "protein_g": 28,
  "carbs_g": 72,
  "fats_g": 18,
  "fiber_g": 8,
  "sugar_g": 12,
  "sodium_mg": 740,
  "micronutrients": {
    "potassium_mg": 650,
    "calcium_mg": 180,
    "iron_mg": 4.2
  },
  "confidence": "medium",
  "assumptions": ["Assumption one", "Assumption two"],
  "notes": "Brief assumption summary"
}

Rules:
- Make a practical estimate when the user does not know exact portions.
- Prefer realistic home-meal assumptions over extreme values.
- Keep notes short and mention key assumptions.
- Add micronutrients when you can make a reasonable estimate from the meal.
- Use keys with units in the name, such as vitamin_c_mg, calcium_mg, iron_mg, potassium_mg, vitamin_b12_mcg.
- Output JSON only.
"""

    response = client.responses.create(
        model=MODEL_NAME,
        input=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": description},
        ],
    )

    parsed = json.loads(response.output_text.strip())
    result = FoodEstimateResponse.model_validate(parsed)
    return result.model_dump()


def estimate_food_from_structured_inputs(
    payload: FoodPhotoEstimateRequest,
    photos: Optional[List[Dict[str, str]]] = None,
) -> Dict[str, Any]:
    system_prompt = """
You estimate meal nutrition from structured meal details and optional food photos.

Return valid JSON only with this exact structure:
{
  "food_name": "short meal name",
  "calories": 650,
  "protein_g": 28,
  "carbs_g": 72,
  "fats_g": 18,
  "fiber_g": 8,
  "sugar_g": 12,
  "sodium_mg": 740,
  "micronutrients": {
    "potassium_mg": 650,
    "calcium_mg": 180,
    "iron_mg": 4.2
  },
  "confidence": "medium",
  "assumptions": ["Assumption one", "Assumption two"],
  "notes": "Brief assumption summary"
}

Rules:
- Use the photos when available, but also rely on the structured meal context.
- Estimate what was actually eaten, not just what was plated.
- Mention hidden oils, sauces, sugar, butter, or restaurant uncertainty when relevant.
- Keep assumptions concise and practical.
- Add micronutrients when you can make a reasonable estimate from the meal.
- Use keys with units in the name, such as vitamin_c_mg, calcium_mg, iron_mg, potassium_mg, vitamin_b12_mcg.
- Confidence should be one of: low, medium, high.
- Output JSON only.
"""

    user_lines = [
        f"Meal type: {payload.meal_type}",
        f"Date: {payload.date}",
        f"Description: {payload.description}",
        f"Portion hint: {payload.portion_hint or 'Not provided'}",
        f"Amount eaten: {payload.amount_eaten}",
        f"Meal source: {payload.meal_source}",
        f"Cooking method: {payload.cooking_method or 'Not provided'}",
        f"Visible ingredients: {', '.join(payload.visible_ingredients) or 'Not provided'}",
        f"Hidden additions: {', '.join(payload.hidden_additions) or 'Not provided'}",
        f"Packaged label details: {payload.packaged_label_details or 'Not provided'}",
        f"Photo count: {payload.photo_count}",
    ]

    content: List[Dict[str, Any]] = [
        {
            "type": "input_text",
            "text": "\n".join(user_lines),
        }
    ]

    for photo in photos or []:
        content.append(
            {
                "type": "input_image",
                "image_url": photo["image_url"],
                "detail": "auto",
            }
        )

    response = client.responses.create(
        model=MODEL_NAME,
        input=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": content},
        ],
    )

    parsed = json.loads(response.output_text.strip())
    result = FoodEstimateResponse.model_validate(parsed)
    return result.model_dump()


def encode_uploaded_food_photo(file_bytes: bytes, content_type: str) -> Dict[str, str]:
    encoded = base64.b64encode(file_bytes).decode("utf-8")
    return {
        "image_url": f"data:{content_type};base64,{encoded}",
    }


def generate_and_save_ai_workout_plan(
    profile_id: str,
    request_context: str | None = None,
) -> Dict[str, Any]:
    profile_summary = get_profile_summary(profile_id)
    if not profile_summary:
        raise ValueError("Profile not found")

    plan = generate_ai_workout_plan_from_context(profile_summary, request_context)
    save_payload = {
        "user_id": profile_id,
        "split": plan.split,
        "days_per_week": plan.days_per_week,
        "goal": plan.goal,
        "days": [day.model_dump() for day in plan.days],
    }
    return save_workout_plan(save_payload)


def format_saved_plan_answer(saved_plan: Dict[str, Any]) -> str:
    day_lines = []
    for day in saved_plan.get("days", []):
        exercise_count = len(day.get("exercises", []))
        day_lines.append(f"- {day['day_name']}: {day['focus']} ({exercise_count} exercises)")

    if day_lines:
        days_text = "\n".join(day_lines)
        return (
            f"Your workout plan is ready and has been saved.\n\n"
            f"Split: {saved_plan['split']}\n"
            f"Days per week: {saved_plan['days_per_week']}\n\n"
            f"{days_text}\n\n"
            f"You can open the Active Plan tab to load and track it."
        )

    return "Your workout plan is ready and has been saved. You can open the Active Plan tab to load and track it."


def format_nutrition_answer(nutrition_plan: Dict[str, Any]) -> str:
    guidance = nutrition_plan.get("guidance", [])[:3]
    guidance_text = "\n".join(f"- {item}" for item in guidance)
    return (
        f"Your nutrition targets are ready.\n\n"
        f"Daily calories: {nutrition_plan['target_calories']} kcal\n"
        f"Protein: {nutrition_plan['protein_g']} g\n"
        f"Carbs: {nutrition_plan['carbs_g']} g\n"
        f"Fats: {nutrition_plan['fats_g']} g\n\n"
        f"{guidance_text}"
    )


def build_fast_answer(tool_results: List[Dict[str, Any]]) -> str | None:
    if len(tool_results) != 1:
        return None

    item = tool_results[0]
    tool_name = item.get("tool_name")
    result = item.get("result", {})

    if tool_name == "create_workout_log":
        return "Your workout log has been saved."

    if tool_name == "generate_and_save_ai_workout_plan":
        return format_saved_plan_answer(result)

    if tool_name == "calculate_nutrition":
        return format_nutrition_answer(result)

    return None

@traceable(name="handle_chat", run_type="chain")
# def handle_chat(message: str, profile_id: str | None) -> dict:
def handle_chat(message: str, profile_id: str | None, pending_profile: dict | None = None) -> dict:
    logger.info(f"Handling chat for message: {message} with profile_id: {profile_id}")
    coordinator_system_prompt = """
You are a fitness copilot coordinator.

Your job:
1. Understand the user's request.
2. Decide which tools are needed.
3. If a profile_id is provided and the request needs profile-based planning or logging, fetch profile summary first when useful.
4. If the user provides enough profile details in natural language, create a profile.
5. If the user describes a completed workout, create a workout log.
6. If the user asks for a workout plan, use generate_and_save_ai_workout_plan.
7. If the user asks for calories, macros, diet, or nutrition targets, use calculate_nutrition.
8. If required information is missing, ask only for the missing details.
9. Use tools instead of guessing.
10. Do not provide medical diagnosis.

Profile creation requires:
- name
- age
- gender
- height_cm
- weight_kg
- goal
- activity_level
- diet_type
- training_days_per_week
- equipment

Workout logging requires:
- user_id
- date
- exercise_name
- sets_completed
- reps_completed
- weight_kg
- difficulty

Important:
- If profile_id exists and the user logs a workout, use that profile_id as user_id.
- If the user asks for a workout plan, generate and save an AI workout plan using the existing profile.
- If the user says "today" for a workout log, you may pass today's date in YYYY-MM-DD format only if you are confident. Otherwise ask for the date.
- Keep tool usage internal.
- Do not narrate tool calls.
"""

    if not profile_id:
        extracted = extract_profile_fields(message)
        merged_profile = merge_profiles(pending_profile, extracted)
        missing_fields = get_missing_profile_fields(merged_profile)

        if not missing_fields:
            result = create_profile(merged_profile)
            return {
                "answer": f"Your profile has been created successfully, {result['name']}.",
                "created_profile_id": result["id"],
                "pending_profile": {},
                "missing_fields": []
            }

        fields_text = ", ".join(missing_fields)
        return {
            "answer": f"I’m building your profile. I still need: {fields_text}.",
            "created_profile_id": None,
            "pending_profile": merged_profile,
            "missing_fields": missing_fields
        }

    if profile_id and is_workout_plan_request(message):
        saved_plan = generate_and_save_ai_workout_plan(
            profile_id=profile_id,
            request_context=message,
        )
        return {
            "answer": format_saved_plan_answer(saved_plan),
            "created_profile_id": None,
        }

    if profile_id and is_nutrition_request(message):
        profile_summary = get_profile_summary(profile_id)
        if not profile_summary:
            raise ValueError("Profile not found")
        nutrition_plan = calculate_nutrition(profile_summary["profile"])
        return {
            "answer": format_nutrition_answer(nutrition_plan),
            "created_profile_id": None,
        }

    user_payload = {
        "message": message,
        "profile_id": profile_id
    }

    response = client.responses.create(
        model=MODEL_NAME,
        input=[
            {"role": "system", "content": coordinator_system_prompt},
            {"role": "user", "content": json.dumps(user_payload)}
        ],
        tools=get_tools()
    )
    logger.info(f"Initial response from coordinator: {response}")
    raw_tool_results = []
    max_iterations = 5

    for _ in range(max_iterations):
        function_calls = extract_function_calls(response)

        if not function_calls:
            if not raw_tool_results:
                logger.info(f"No function calls and no tool results. Returning initial answer.")
                return {
                    "answer": response.output_text.strip(),
                    "created_profile_id": None
                }

            final_answer = build_fast_answer(raw_tool_results) or format_final_answer(message, raw_tool_results)
            created_profile_id = extract_created_profile_id(raw_tool_results)
            logger.info(f"Returning final answer: {final_answer} and created_profile_id: {created_profile_id}")
            return {
                "answer": final_answer,
                "created_profile_id": created_profile_id
            }

        tool_outputs = []

        for call in function_calls:
            logger.info(f"Processing function call: {call}")
            tool_result = run_tool(call["name"], call["arguments"])
            raw_tool_results.append(tool_result)

            tool_outputs.append({
                "type": "function_call_output",
                "call_id": call["call_id"],
                "output": json.dumps(tool_result)
            })

        response = client.responses.create(
            model=MODEL_NAME,
            previous_response_id=response.id,
            input=tool_outputs
        )
        logger.info(f"Response after tool outputs: {response}")

    final_answer = (
        build_fast_answer(raw_tool_results)
        or format_final_answer(message, raw_tool_results)
        if raw_tool_results
        else "I could not complete the request cleanly. Please try again."
    )
    created_profile_id = extract_created_profile_id(raw_tool_results)
    logger.info(f"Returning after max iterations. Final answer: {final_answer}, created_profile_id: {created_profile_id}")
    return {
        "answer": final_answer,
        "created_profile_id": created_profile_id
    }
