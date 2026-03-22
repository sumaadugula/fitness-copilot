from app.schema.user_profile import UserProfileCreate
from app.schema.workout import Exercise, WorkoutDay, WorkoutPlan


def has_equipment(user_equipment: list[str], item: str) -> bool:
    return item.lower() in [eq.lower() for eq in user_equipment]


def get_exercise_pool(equipment: list[str]) -> dict:
    has_dumbbells = has_equipment(equipment, "dumbbells")
    has_bench = has_equipment(equipment, "bench")
    has_barbell = has_equipment(equipment, "barbell")
    has_machine = has_equipment(equipment, "machine")

    pool = {
        "push": [],
        "pull": [],
        "legs": [],
        "upper": [],
        "full_body": []
    }

    if has_dumbbells:
        pool["push"].extend([
            Exercise(name="Dumbbell Bench Press" if has_bench else "Dumbbell Floor Press", sets=3, reps="8-12", rest_seconds=90, notes="Control the lowering phase"),
            Exercise(name="Dumbbell Shoulder Press", sets=3, reps="8-12", rest_seconds=90, notes="Keep core tight"),
            Exercise(name="Dumbbell Lateral Raise", sets=3, reps="12-15", rest_seconds=60, notes="Use light weight and strict form"),
            Exercise(name="Dumbbell Overhead Tricep Extension", sets=3, reps="10-12", rest_seconds=60, notes="Keep elbows stable"),
        ])

        pool["pull"].extend([
            Exercise(name="One-Arm Dumbbell Row", sets=3, reps="8-12 each side", rest_seconds=90, notes="Pull elbow toward hip"),
            Exercise(name="Dumbbell Romanian Deadlift", sets=3, reps="8-12", rest_seconds=90, notes="Keep back neutral"),
            Exercise(name="Dumbbell Bicep Curl", sets=3, reps="10-12", rest_seconds=60, notes="Avoid swinging"),
            Exercise(name="Rear Delt Dumbbell Fly", sets=3, reps="12-15", rest_seconds=60, notes="Use slow reps"),
        ])

        pool["legs"].extend([
            Exercise(name="Goblet Squat", sets=3, reps="8-12", rest_seconds=90, notes="Keep chest upright"),
            Exercise(name="Dumbbell Romanian Deadlift", sets=3, reps="8-12", rest_seconds=90, notes="Push hips back"),
            Exercise(name="Reverse Lunge", sets=3, reps="8-10 each leg", rest_seconds=90, notes="Step back softly"),
            Exercise(name="Standing Calf Raise", sets=3, reps="15-20", rest_seconds=45, notes="Pause at the top"),
        ])

        pool["upper"].extend([
            Exercise(name="Dumbbell Bench Press" if has_bench else "Dumbbell Floor Press", sets=3, reps="8-12", rest_seconds=90, notes="Focus on control"),
            Exercise(name="One-Arm Dumbbell Row", sets=3, reps="8-12 each side", rest_seconds=90, notes="Keep torso stable"),
            Exercise(name="Dumbbell Shoulder Press", sets=3, reps="8-12", rest_seconds=90, notes="Do not arch back"),
            Exercise(name="Dumbbell Bicep Curl", sets=2, reps="10-12", rest_seconds=60, notes="Full range of motion"),
            Exercise(name="Dumbbell Overhead Tricep Extension", sets=2, reps="10-12", rest_seconds=60, notes="Move under control"),
        ])

        pool["full_body"].extend([
            Exercise(name="Goblet Squat", sets=3, reps="8-12", rest_seconds=90, notes="Brace core"),
            Exercise(name="Dumbbell Bench Press" if has_bench else "Dumbbell Floor Press", sets=3, reps="8-12", rest_seconds=90, notes="Controlled reps"),
            Exercise(name="One-Arm Dumbbell Row", sets=3, reps="8-12 each side", rest_seconds=90, notes="Keep shoulders square"),
            Exercise(name="Dumbbell Romanian Deadlift", sets=3, reps="8-12", rest_seconds=90, notes="Hinge from hips"),
            Exercise(name="Dumbbell Shoulder Press", sets=2, reps="10-12", rest_seconds=60, notes="Keep wrists stacked"),
        ])

    if has_barbell:
        pool["legs"].append(
            Exercise(name="Barbell Back Squat", sets=3, reps="5-8", rest_seconds=120, notes="Prioritize form before load")
        )

    if has_machine:
        pool["push"].append(
            Exercise(name="Chest Press Machine", sets=3, reps="8-12", rest_seconds=75, notes="Adjust seat height correctly")
        )
        pool["pull"].append(
            Exercise(name="Lat Pulldown", sets=3, reps="8-12", rest_seconds=75, notes="Pull to upper chest")
        )

    if not any(pool.values()):
        bodyweight = [
            Exercise(name="Bodyweight Squat", sets=3, reps="12-15", rest_seconds=60, notes="Move with control"),
            Exercise(name="Push-Up", sets=3, reps="6-12", rest_seconds=60, notes="Use incline if needed"),
            Exercise(name="Glute Bridge", sets=3, reps="12-15", rest_seconds=60, notes="Squeeze glutes at top"),
            Exercise(name="Bird Dog", sets=3, reps="10 each side", rest_seconds=45, notes="Keep hips stable"),
        ]
        pool["full_body"] = bodyweight
        pool["upper"] = bodyweight[:2]
        pool["legs"] = bodyweight[0:1] + bodyweight[2:3]
        pool["push"] = [bodyweight[1]]
        pool["pull"] = [Exercise(name="Towel Row / Resistance Row", sets=3, reps="10-12", rest_seconds=60, notes="Use safe anchor only")]

    return pool


def choose_split(training_days_per_week: int) -> str:
    if training_days_per_week <= 3:
        return "full_body"
    elif training_days_per_week == 4:
        return "upper_lower"
    else:
        return "push_pull_legs_upper_lower"


def build_full_body_plan(profile: UserProfileCreate, pool: dict) -> WorkoutPlan:
    workouts = []
    for i in range(profile.training_days_per_week):
        workouts.append(
            WorkoutDay(
                day_name=f"Day {i + 1}",
                focus="Full Body",
                exercises=pool["full_body"]
            )
        )

    return WorkoutPlan(
        split="Full Body",
        days_per_week=profile.training_days_per_week,
        goal=profile.goal,
        equipment=profile.equipment,
        workouts=workouts
    )


def build_upper_lower_plan(profile: UserProfileCreate, pool: dict) -> WorkoutPlan:
    workouts = [
        WorkoutDay(day_name="Day 1", focus="Upper Body", exercises=pool["upper"]),
        WorkoutDay(day_name="Day 2", focus="Lower Body", exercises=pool["legs"]),
        WorkoutDay(day_name="Day 3", focus="Upper Body", exercises=pool["upper"]),
        WorkoutDay(day_name="Day 4", focus="Lower Body", exercises=pool["legs"]),
    ]

    return WorkoutPlan(
        split="Upper / Lower",
        days_per_week=4,
        goal=profile.goal,
        equipment=profile.equipment,
        workouts=workouts
    )


def build_five_day_plan(profile: UserProfileCreate, pool: dict) -> WorkoutPlan:
    workouts = [
        WorkoutDay(day_name="Day 1", focus="Push", exercises=pool["push"]),
        WorkoutDay(day_name="Day 2", focus="Pull", exercises=pool["pull"]),
        WorkoutDay(day_name="Day 3", focus="Legs", exercises=pool["legs"]),
        WorkoutDay(day_name="Day 4", focus="Upper Body", exercises=pool["upper"]),
        WorkoutDay(day_name="Day 5", focus="Lower Body", exercises=pool["legs"]),
    ]

    return WorkoutPlan(
        split="Push / Pull / Legs / Upper / Lower",
        days_per_week=profile.training_days_per_week,
        goal=profile.goal,
        equipment=profile.equipment,
        workouts=workouts
    )


def generate_workout_plan(profile: UserProfileCreate) -> WorkoutPlan:
    pool = get_exercise_pool(profile.equipment)
    split = choose_split(profile.training_days_per_week)

    if split == "full_body":
        return build_full_body_plan(profile, pool)
    elif split == "upper_lower":
        return build_upper_lower_plan(profile, pool)
    else:
        return build_five_day_plan(profile, pool)