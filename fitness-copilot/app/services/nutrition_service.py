from app.schema.user_profile import UserProfileCreate
from app.schema.nutrition import NutritionPlan


def calculate_bmr(profile: UserProfileCreate) -> float:
    """
    Mifflin-St Jeor Equation
    """
    gender = profile.gender.lower()

    if gender == "male":
        return (10 * profile.weight_kg) + (6.25 * profile.height_cm) - (5 * profile.age) + 5
    else:
        return (10 * profile.weight_kg) + (6.25 * profile.height_cm) - (5 * profile.age) - 161


def get_activity_multiplier(activity_level: str) -> float:
    mapping = {
        "low": 1.2,
        "moderate": 1.55,
        "high": 1.725
    }
    return mapping.get(activity_level.lower(), 1.2)


def calculate_maintenance_calories(profile: UserProfileCreate) -> int:
    bmr = calculate_bmr(profile)
    multiplier = get_activity_multiplier(profile.activity_level)
    return round(bmr * multiplier)


def calculate_target_calories(maintenance_calories: int, goal: str) -> int:
    if goal == "lose_fat":
        return max(1200, maintenance_calories - 400)
    elif goal == "gain_muscle":
        return maintenance_calories + 250
    return maintenance_calories


def calculate_protein(profile: UserProfileCreate, target_calories: int) -> int:
    if profile.goal == "lose_fat":
        return round(profile.weight_kg * 2.0)
    elif profile.goal == "gain_muscle":
        return round(profile.weight_kg * 1.8)
    return round(profile.weight_kg * 1.6)


def calculate_fats(target_calories: int) -> int:
    fat_calories = target_calories * 0.25
    return round(fat_calories / 9)


def calculate_carbs(target_calories: int, protein_g: int, fats_g: int) -> int:
    used_calories = (protein_g * 4) + (fats_g * 9)
    remaining = target_calories - used_calories
    carbs = remaining / 4
    return max(0, round(carbs))


def build_guidance(profile: UserProfileCreate, nutrition: NutritionPlan) -> list[str]:
    guidance = [
        f"Aim for about {nutrition.protein_g} g protein daily.",
        "Split protein across 3 to 5 meals for easier adherence.",
        "Prefer mostly whole foods and consistent meal timing."
    ]

    if profile.diet_type == "veg":
        guidance.append("Include vegetarian protein sources like paneer, curd, Greek yogurt, tofu, soy chunks, dals, and beans.")
    elif profile.diet_type == "vegan":
        guidance.append("Use vegan protein sources like tofu, tempeh, soy chunks, lentils, beans, chickpeas, and pea/soy protein.")
    else:
        guidance.append("Use lean protein sources like eggs, chicken, fish, curd, Greek yogurt, and dals.")

    if profile.goal == "lose_fat":
        guidance.append("For fat loss, keep portions consistent and prioritize protein and fiber.")
    elif profile.goal == "gain_muscle":
        guidance.append("For muscle gain, try to eat around workouts and maintain a small calorie surplus.")
    else:
        guidance.append("For maintenance, focus on consistency and performance in training.")

    return guidance


def calculate_nutrition_plan(profile: UserProfileCreate) -> NutritionPlan:
    maintenance = calculate_maintenance_calories(profile)
    target = calculate_target_calories(maintenance, profile.goal)
    protein_g = calculate_protein(profile, target)
    fats_g = calculate_fats(target)
    carbs_g = calculate_carbs(target, protein_g, fats_g)

    nutrition = NutritionPlan(
        goal=profile.goal,
        maintenance_calories=maintenance,
        target_calories=target,
        protein_g=protein_g,
        fats_g=fats_g,
        carbs_g=carbs_g,
        guidance=[]
    )

    nutrition.guidance = build_guidance(profile, nutrition)
    return nutrition