import os
from datetime import date, datetime, timedelta
from collections import defaultdict
import requests
import streamlit as st
from dotenv import load_dotenv

load_dotenv()

CORE_API_BASE_URL = os.getenv("CRUD_API_BASE_URL", "http://127.0.0.1:8000")
AI_API_BASE_URL = os.getenv("AI_API_BASE_URL", "http://127.0.0.1:8001")

st.set_page_config(page_title="Fitness Copilot Demo", page_icon="💪", layout="wide")


# ----------------------------
# Helpers
# ----------------------------
def init_session_state():
    if "profile_id" not in st.session_state:
        st.session_state.profile_id = ""
    if "profile_id_input" not in st.session_state:
        st.session_state.profile_id_input = ""
    if "chat_history" not in st.session_state:
        st.session_state.chat_history = []
    if "pending_profile" not in st.session_state:
        st.session_state.pending_profile = {}
    if "active_plan" not in st.session_state:
        st.session_state.active_plan = None
    if "active_day_index" not in st.session_state:
        st.session_state.active_day_index = 0
    if "food_draft" not in st.session_state:
        st.session_state.food_draft = {
            "food_name": "",
            "calories": 400,
            "protein_g": 20.0,
            "carbs_g": 40.0,
            "fats_g": 12.0,
            "notes": "",
        }


def inject_custom_css():
    st.markdown(
        """
        <style>
            .stApp {
                background:
                    radial-gradient(circle at top left, rgba(255, 209, 102, 0.18), transparent 28%),
                    radial-gradient(circle at top right, rgba(66, 133, 244, 0.12), transparent 24%),
                    linear-gradient(180deg, #fcfbf7 0%, #f3f5ef 100%);
                color: #1f2933;
            }
            [data-testid="stHeader"] {
                background: rgba(252, 251, 247, 0.88);
                backdrop-filter: blur(8px);
            }
            [data-testid="stSidebar"] {
                background: linear-gradient(180deg, #f6efe1 0%, #efe5d2 100%);
                border-right: 1px solid rgba(168, 143, 93, 0.18);
            }
            [data-testid="stSidebar"] [data-testid="stMarkdown"],
            [data-testid="stSidebar"] [data-testid="stText"],
            [data-testid="stSidebar"] label,
            [data-testid="stSidebar"] p,
            [data-testid="stSidebar"] h1,
            [data-testid="stSidebar"] h2,
            [data-testid="stSidebar"] h3 {
                color: #2f3a2f;
            }
            [data-testid="stSidebar"] .stTextInput input {
                background: rgba(255, 252, 246, 0.96);
                color: #223127;
                border: 1px solid rgba(121, 101, 59, 0.18);
                border-radius: 14px;
            }
            [data-testid="stSidebar"] .stTextInput input::placeholder {
                color: #8a816f;
            }
            [data-testid="stSidebar"] button[kind="secondary"],
            [data-testid="stSidebar"] button[kind="primary"] {
                background: linear-gradient(135deg, #2d6a4f 0%, #40916c 100%);
                color: #f8fbf8;
                border: none;
                font-weight: 600;
                border-radius: 999px;
                box-shadow: 0 10px 20px rgba(45, 106, 79, 0.18);
            }
            [data-testid="stSidebar"] button[kind="secondary"]:hover,
            [data-testid="stSidebar"] button[kind="primary"]:hover {
                background: linear-gradient(135deg, #24563f 0%, #34785a 100%);
                color: #ffffff;
            }
            [data-testid="stSidebar"] code {
                background: rgba(64, 145, 108, 0.12);
                color: #24563f;
                padding: 0.15rem 0.35rem;
                border-radius: 0.35rem;
            }
            .block-container {
                padding-top: 2rem;
                padding-bottom: 2.5rem;
            }
            .app-hero {
                background:
                    linear-gradient(135deg, rgba(255, 248, 235, 0.95) 0%, rgba(252, 241, 214, 0.95) 100%);
                color: #21312a;
                border: 1px solid rgba(176, 150, 95, 0.16);
                border-radius: 24px;
                padding: 1.4rem 1.6rem;
                margin-bottom: 1.25rem;
                box-shadow: 0 18px 45px rgba(83, 72, 44, 0.08);
            }
            .app-hero h1 {
                margin: 0;
                font-size: 2rem;
            }
            .app-hero p {
                margin: 0.35rem 0 0;
                font-size: 0.98rem;
                color: #5b665d;
            }
            [data-baseweb="tab-list"] {
                gap: 0.5rem;
                background: rgba(255, 255, 255, 0.58);
                padding: 0.4rem;
                border-radius: 999px;
                border: 1px solid rgba(176, 150, 95, 0.14);
                width: fit-content;
            }
            [data-baseweb="tab"] {
                background: transparent;
                border-radius: 999px;
                padding: 0.35rem 1rem;
                color: #516058;
            }
            [data-baseweb="tab"][aria-selected="true"] {
                background: linear-gradient(135deg, #2d6a4f 0%, #40916c 100%);
                color: #f8fbf8;
            }
            div[data-testid="stMetric"] {
                background: rgba(255, 255, 255, 0.72);
                border: 1px solid rgba(176, 150, 95, 0.14);
                border-radius: 18px;
                padding: 0.85rem 1rem;
                box-shadow: 0 10px 30px rgba(86, 78, 55, 0.05);
            }
            div[data-testid="stForm"] {
                background: rgba(255, 255, 255, 0.72);
                border: 1px solid rgba(176, 150, 95, 0.14);
                border-radius: 20px;
                padding: 1rem 1rem 0.5rem;
                box-shadow: 0 10px 30px rgba(86, 78, 55, 0.05);
            }
            button[kind="primary"] {
                background: linear-gradient(135deg, #d97706 0%, #ea9a2b 100%);
                color: #fffaf1;
                border: none;
                border-radius: 999px;
                box-shadow: 0 12px 24px rgba(217, 119, 6, 0.18);
            }
            button[kind="primary"]:hover {
                background: linear-gradient(135deg, #b86100 0%, #cf8212 100%);
                color: #fffaf1;
            }
            button[kind="secondary"] {
                border-radius: 999px;
            }
            .stDataFrame, [data-testid="stTable"] {
                background: rgba(255, 255, 255, 0.72);
                border-radius: 18px;
                overflow: hidden;
            }
        </style>
        """,
        unsafe_allow_html=True,
    )


def create_profile(profile_data: dict):
    response = requests.post(
        f"{CORE_API_BASE_URL}/api/profiles/",
        json=profile_data,
        timeout=30
    )
    response.raise_for_status()
    return response.json()


def get_profile_summary(profile_id: str):
    response = requests.get(
        f"{CORE_API_BASE_URL}/api/profiles/{profile_id}/summary",
        timeout=30
    )
    response.raise_for_status()
    return response.json()


def get_nutrition_plan(profile_data: dict):
    response = requests.post(
        f"{CORE_API_BASE_URL}/api/nutrition/calculate",
        json=profile_data,
        timeout=30
    )
    response.raise_for_status()
    return response.json()


def get_latest_plan(profile_id: str):
    response = requests.get(
        f"{CORE_API_BASE_URL}/api/plans/user/{profile_id}/latest",
        timeout=30
    )
    response.raise_for_status()
    return response.json()


def send_chat(message: str, profile_id: str | None, pending_profile: dict | None):
    payload = {
        "message": message,
        "profile_id": profile_id if profile_id else None,
        "pending_profile": pending_profile or {}
    }

    response = requests.post(
        f"{AI_API_BASE_URL}/api/chat/",
        json=payload,
        timeout=(5, 180)
    )

    if not response.ok:
        raise Exception(f"Status {response.status_code}: {response.text}")

    return response.json()


def request_workout_plan_from_chat(profile_id: str, request_context: str):
    return send_chat(
        message=request_context,
        profile_id=profile_id,
        pending_profile={}
    )


def create_workout_log(payload: dict):
    response = requests.post(
        f"{CORE_API_BASE_URL}/api/logs/workout",
        json=payload,
        timeout=30
    )
    response.raise_for_status()
    return response.json()


def update_plan_exercise(exercise_id: str, payload: dict):
    response = requests.put(
        f"{CORE_API_BASE_URL}/api/plans/exercises/{exercise_id}",
        json=payload,
        timeout=30
    )
    response.raise_for_status()
    return response.json()


def create_checkin(payload: dict):
    response = requests.post(
        f"{CORE_API_BASE_URL}/api/logs/checkin",
        json=payload,
        timeout=30
    )
    response.raise_for_status()
    return response.json()


def create_food_log(payload: dict):
    response = requests.post(
        f"{CORE_API_BASE_URL}/api/logs/food",
        json=payload,
        timeout=30
    )
    response.raise_for_status()
    return response.json()


def estimate_food_from_description(description: str):
    response = requests.post(
        f"{AI_API_BASE_URL}/api/chat/estimate-food",
        json={"description": description},
        timeout=(5, 120)
    )
    response.raise_for_status()
    return response.json()


def estimate_calories_burned(workout: dict) -> int:
    difficulty_multiplier = {
        "easy": 1.0,
        "medium": 1.15,
        "hard": 1.3,
    }
    sets = workout.get("sets_completed", 0)
    reps = workout.get("reps_completed", 0)
    weight = workout.get("weight_kg", 0.0)
    difficulty = difficulty_multiplier.get(workout.get("difficulty", "medium"), 1.15)
    base = 12 + (sets * 7) + (reps * 0.45) + min(weight * 0.35, 30)
    return round(base * difficulty)


def build_dashboard_rows(summary: dict) -> list[dict]:
    grouped = defaultdict(lambda: {
        "date": "",
        "exercise_count": 0,
        "sets": 0,
        "volume_kg": 0.0,
        "calories_burned": 0,
    })

    for workout in summary.get("recent_workouts", []):
        day = grouped[workout["date"]]
        day["date"] = workout["date"]
        day["exercise_count"] += 1
        day["sets"] += workout["sets_completed"]
        day["volume_kg"] += (
            workout["sets_completed"] * workout["reps_completed"] * workout["weight_kg"]
        )
        day["calories_burned"] += estimate_calories_burned(workout)

    rows = list(grouped.values())
    rows.sort(key=lambda item: item["date"], reverse=True)
    return rows


def build_food_dashboard_rows(summary: dict) -> list[dict]:
    grouped = defaultdict(lambda: {
        "date": "",
        "entries": 0,
        "calories": 0,
        "protein_g": 0.0,
        "carbs_g": 0.0,
        "fats_g": 0.0,
    })

    for food in summary.get("recent_food_logs", []):
        day = grouped[food["date"]]
        day["date"] = food["date"]
        day["entries"] += 1
        day["calories"] += food["calories"]
        day["protein_g"] += food.get("protein_g") or 0.0
        day["carbs_g"] += food.get("carbs_g") or 0.0
        day["fats_g"] += food.get("fats_g") or 0.0

    rows = list(grouped.values())
    rows.sort(key=lambda item: item["date"], reverse=True)
    return rows


def in_last_days(date_text: str, days: int = 7) -> bool:
    try:
        item_date = datetime.strptime(date_text, "%Y-%m-%d").date()
    except Exception:
        return False
    start_date = date.today() - timedelta(days=days - 1)
    return start_date <= item_date <= date.today()


def parse_iso_date(date_text: str):
    try:
        return datetime.strptime(date_text, "%Y-%m-%d").date()
    except Exception:
        return None


def filter_rows_by_range(rows: list[dict], range_option: str) -> list[dict]:
    if range_option == "All time":
        return rows

    days_map = {
        "Last 7 days": 7,
        "Last 14 days": 14,
        "Last 30 days": 30,
    }
    days = days_map.get(range_option, 7)
    start_date = date.today() - timedelta(days=days - 1)

    filtered = []
    for row in rows:
        row_date = parse_iso_date(row.get("date", ""))
        if row_date and start_date <= row_date <= date.today():
            filtered.append(row)
    return filtered


def build_weekly_snapshot(summary: dict) -> dict:
    workout_rows = [row for row in build_dashboard_rows(summary) if in_last_days(row["date"], 7)]
    food_rows = [row for row in build_food_dashboard_rows(summary) if in_last_days(row["date"], 7)]
    recent_checkins = [item for item in summary.get("recent_checkins", []) if in_last_days(item["date"], 7)]

    return {
        "workout_days": len(workout_rows),
        "food_days": len(food_rows),
        "calories_burned": sum(row["calories_burned"] for row in workout_rows),
        "calories_intake": sum(row["calories"] for row in food_rows),
        "exercises_logged": sum(row["exercise_count"] for row in workout_rows),
        "avg_daily_intake": round(sum(row["calories"] for row in food_rows) / len(food_rows)) if food_rows else 0,
        "latest_checkin": recent_checkins[0] if recent_checkins else None,
    }


# ----------------------------
# UI
# ----------------------------
init_session_state()
inject_custom_css()

st.markdown(
    """
    <section class="app-hero">
        <h1>Fitness Copilot</h1>
        <p>Your training dashboard, coach, workout planner, and daily logging flow in one place.</p>
    </section>
    """,
    unsafe_allow_html=True,
)

with st.sidebar:
    st.header("Quick Access")
    st.caption("Load a profile and keep your current coaching session tidy.")

    st.text_input("Profile ID", key="profile_id_input")

    if st.button("Load Profile ID"):
        st.session_state.profile_id = st.session_state.profile_id_input.strip()
        st.success("Profile ID loaded into session.")
        st.rerun()

    st.write(f"Active Profile ID: `{st.session_state.profile_id or 'Not loaded'}`")

    if st.button("Clear Chat"):
        st.session_state.chat_history = []
        st.session_state.pending_profile = {}
        st.success("Chat cleared.")

tab_dashboard, tab_profile, tab_coach, tab_plan, tab_logs = st.tabs([
    "Dashboard",
    "Profile",
    "Coach",
    "Plan",
    "Logs",
])

# ----------------------------
# Dashboard Tab
# ----------------------------
with tab_dashboard:
    st.subheader("Progress Dashboard")
    st.caption("Daily progress and calorie-burn estimates from your recent logged workouts.")

    if not st.session_state.profile_id:
        st.info("Create or load a profile first.")
    else:
        if st.button("Load Dashboard"):
            try:
                st.session_state.dashboard_summary = get_profile_summary(st.session_state.profile_id)
                try:
                    st.session_state.dashboard_plan = get_latest_plan(st.session_state.profile_id)
                except Exception:
                    st.session_state.dashboard_plan = None
                st.session_state.dashboard_nutrition = get_nutrition_plan(
                    st.session_state.dashboard_summary["profile"]
                )
                st.success("Dashboard loaded.")
            except Exception as e:
                st.error(f"Failed to load dashboard: {e}")

        summary = st.session_state.get("dashboard_summary")
        active_plan = st.session_state.get("dashboard_plan")
        nutrition_plan = st.session_state.get("dashboard_nutrition")

        if summary:
            dashboard_rows = build_dashboard_rows(summary)
            food_rows = build_food_dashboard_rows(summary)
            weekly_snapshot = build_weekly_snapshot(summary)
            range_option = st.selectbox(
                "History range",
                ["Last 7 days", "Last 14 days", "Last 30 days", "All time"],
                index=0,
            )
            filtered_workout_rows = filter_rows_by_range(dashboard_rows, range_option)
            filtered_food_rows = filter_rows_by_range(food_rows, range_option)

            if active_plan:
                total_exercises = sum(len(day["exercises"]) for day in active_plan["days"])
                completed_exercises = sum(
                    1
                    for day in active_plan["days"]
                    for exercise in day["exercises"]
                    if exercise["is_completed"]
                )
                adherence_pct = round((completed_exercises / total_exercises) * 100) if total_exercises else 0

                metric1, metric2, metric3 = st.columns(3)
                metric1.metric("Plan Adherence", f"{adherence_pct}%")
                metric2.metric("Completed Exercises", f"{completed_exercises}/{total_exercises}")
                metric3.metric("Current Split", active_plan["split"])

                st.markdown("### Day-by-Day Plan Progress")
                for day in active_plan["days"]:
                    day_total = len(day["exercises"])
                    day_done = sum(1 for exercise in day["exercises"] if exercise["is_completed"])
                    st.write(f"{day['day_name']} | {day['focus']} | {day_done}/{day_total} exercises completed")
                    st.progress((day_done / day_total) if day_total else 0)
            else:
                st.info("No active saved plan found yet. Generate one in the Active Plan tab to see adherence here.")

            st.markdown("### This Week")
            week_target_total = (nutrition_plan["target_calories"] * 7) if nutrition_plan else 0
            week_delta = (weekly_snapshot["calories_intake"] - week_target_total) if nutrition_plan else 0
            metric1, metric2, metric3, metric4 = st.columns(4)
            metric1.metric("Workout Days", weekly_snapshot["workout_days"])
            metric2.metric("Exercises Logged", weekly_snapshot["exercises_logged"])
            metric3.metric("Weekly Intake", weekly_snapshot["calories_intake"])
            metric4.metric("Weekly Burn", weekly_snapshot["calories_burned"])

            if nutrition_plan:
                st.caption(
                    f"7-day calorie target: {week_target_total} kcal | "
                    f"Delta vs target: {week_delta:+} kcal"
                )

            latest_checkin = weekly_snapshot["latest_checkin"]
            if latest_checkin:
                st.write(
                    f"Latest weekly check-in: {latest_checkin['date']} | "
                    f"Weight {latest_checkin['weight_kg']} kg | "
                    f"Energy {latest_checkin['energy_score']}/10 | "
                    f"Sleep {latest_checkin['sleep_score']}/10 | "
                    f"Adherence {latest_checkin['adherence_score']}/10"
                )

            next_week_prompt = (
                "Generate and save my next week's workout plan using my profile, recent adherence, "
                "and recovery context. Include strength and cardio/conditioning where appropriate."
            )
            if st.button("Generate Next Week Plan"):
                try:
                    result = request_workout_plan_from_chat(
                        st.session_state.profile_id,
                        next_week_prompt
                    )
                    st.session_state.chat_history.append({
                        "role": "assistant",
                        "content": result["answer"]
                    })
                    st.session_state.active_plan = get_latest_plan(st.session_state.profile_id)
                    st.session_state.dashboard_plan = st.session_state.active_plan
                    st.success("Next week's plan generated and set as active.")
                    st.markdown(result["answer"])
                except Exception as e:
                    st.error(f"Failed to generate next week's plan: {e}")

            st.markdown("### Energy Dashboard")
            total_burn = sum(row["calories_burned"] for row in filtered_workout_rows)
            total_intake = sum(row["calories"] for row in filtered_food_rows)
            target_daily = nutrition_plan["target_calories"] if nutrition_plan else 0
            today_key = str(date.today())
            today_intake = next((row["calories"] for row in filtered_food_rows if row["date"] == today_key), 0)
            today_burn = next((row["calories_burned"] for row in filtered_workout_rows if row["date"] == today_key), 0)
            metric1, metric2, metric3, metric4 = st.columns(4)
            metric1.metric("Daily Calorie Target", target_daily if target_daily else "-")
            metric2.metric("Today's Intake", today_intake)
            metric3.metric("Today's Burn", today_burn)
            metric4.metric("Net Today", today_intake - today_burn)

            if nutrition_plan:
                st.caption(
                    f"Macro target: {nutrition_plan['protein_g']}g protein | "
                    f"{nutrition_plan['carbs_g']}g carbs | {nutrition_plan['fats_g']}g fats"
                )

            st.markdown("### Recent Workout Days")
            if filtered_workout_rows:
                total_exercises = sum(row["exercise_count"] for row in filtered_workout_rows)
                metric1, metric2, metric3 = st.columns(3)
                metric1.metric("Logged Workout Days", len(filtered_workout_rows))
                metric2.metric("Exercises Logged", total_exercises)
                metric3.metric("Approx Calories Burned", total_burn)

                st.caption("Calories burned are rough estimates based on logged sets, reps, weight, and difficulty.")
                st.dataframe(
                    [
                        {
                            "Date": row["date"],
                            "Exercises": row["exercise_count"],
                            "Sets": row["sets"],
                            "Volume (kg)": round(row["volume_kg"], 1),
                            "Approx Calories Burned": row["calories_burned"],
                        }
                        for row in filtered_workout_rows
                    ],
                    use_container_width=True
                )
            else:
                st.info(f"No workout logs found for {range_option.lower()}.")

            st.markdown("### Recent Food Intake")
            if filtered_food_rows:
                avg_intake = round(total_intake / len(filtered_food_rows))
                delta_vs_target = (avg_intake - target_daily) if target_daily else 0
                metric1, metric2, metric3 = st.columns(3)
                metric1.metric("Days With Food Logs", len(filtered_food_rows))
                metric2.metric("Average Daily Intake", avg_intake)
                metric3.metric("Avg vs Target", delta_vs_target if target_daily else "-")

                st.dataframe(
                    [
                        {
                            "Date": row["date"],
                            "Entries": row["entries"],
                            "Calories": row["calories"],
                            "Protein (g)": round(row["protein_g"], 1),
                            "Carbs (g)": round(row["carbs_g"], 1),
                            "Fats (g)": round(row["fats_g"], 1),
                            "Target Delta": (row["calories"] - target_daily) if target_daily else None,
                        }
                        for row in filtered_food_rows
                    ],
                    use_container_width=True
                )
            else:
                st.info(f"No food logs found for {range_option.lower()}.")
        else:
            st.info("Load the dashboard to see adherence and daily workout progress.")

# ----------------------------
# Profile Tab
# ----------------------------
with tab_profile:
    st.subheader("Create New Profile")

    with st.form("create_profile_form"):
        col1, col2 = st.columns(2)

        with col1:
            name = st.text_input("Name", value="")
            age = st.number_input("Age", min_value=15, max_value=80, value=18)
            gender = st.selectbox("Gender", ["female", "male"], index=0)
            height_cm = st.number_input("Height (cm)", min_value=100.0, max_value=250.0, value=170.0)
            weight_kg = st.number_input("Weight (kg)", min_value=30.0, max_value=300.0, value=70.0)

        with col2:
            goal = st.selectbox("Goal", ["lose_fat", "gain_muscle", "maintain"], index=0)
            activity_level = st.selectbox("Activity Level", ["low", "moderate", "high"], index=0)
            diet_type = st.selectbox("Diet Type", ["veg", "non_veg", "vegan"], index=0)
            training_days_per_week = st.number_input("Training Days / Week", min_value=2, max_value=6, value=2)

        equipment = st.multiselect(
            "Equipment",
            ["dumbbells", "bench", "barbell", "machine"],
            default=[]
        )

        limitations_text = st.text_input("Limitations (comma separated)", value="")

        submitted = st.form_submit_button("Create Profile")

        if submitted:
            try:
                limitations = [x.strip() for x in limitations_text.split(",") if x.strip()]

                payload = {
                    "name": name.strip(),
                    "age": age,
                    "gender": gender,
                    "height_cm": height_cm,
                    "weight_kg": weight_kg,
                    "goal": goal,
                    "activity_level": activity_level,
                    "diet_type": diet_type,
                    "training_days_per_week": training_days_per_week,
                    "equipment": equipment,
                    "limitations": limitations
                }

                result = create_profile(payload)
                st.session_state.profile_id = result["id"]

                st.success("Profile created successfully.")
                st.caption("Your new profile is now active and ready for planning.")

            except Exception as e:
                st.error(f"Failed to create profile: {e}")

# ----------------------------
# Chat Tab
# ----------------------------
with tab_coach:
    st.subheader("AI Chat")
    st.caption("Ask the coach to create a workout plan, adjust it, or help you log training.")

    for item in st.session_state.chat_history:
        with st.chat_message(item["role"]):
            st.markdown(item["content"])

    user_message = st.chat_input("Ask for workout, nutrition, or both...")

    if user_message:
        st.session_state.chat_history.append({
            "role": "user",
            "content": user_message
        })

        with st.chat_message("user"):
            st.markdown(user_message)

        try:
            with st.spinner("Thinking..."):
                result = send_chat(
                    user_message,
                    st.session_state.profile_id or None,
                    st.session_state.pending_profile
                )

                answer = result["answer"]
                created_profile_id = result.get("created_profile_id")
                pending_profile = result.get("pending_profile") or {}
                missing_fields = result.get("missing_fields") or []

                st.session_state.pending_profile = pending_profile

                if created_profile_id:
                    st.session_state.profile_id = created_profile_id
                    st.session_state.pending_profile = {}

            st.session_state.chat_history.append({
                "role": "assistant",
                "content": answer
            })

            with st.chat_message("assistant"):
                st.markdown(answer)
            if created_profile_id:
                st.success(f"New profile created and set as active: {created_profile_id}")
            if "workout plan" in user_message.lower() or "plan" in user_message.lower():
                st.info("If a new plan was created, load it in the Active Plan tab.")

        except Exception as e:
            error_text = f"Chat failed: {e}"
            st.session_state.chat_history.append({
                "role": "assistant",
                "content": error_text
            })
            with st.chat_message("assistant"):
                st.error(error_text)

# ----------------------------
# Active Plan Tab
# ----------------------------
with tab_plan:
    st.subheader("Active Workout Plan")

    if not st.session_state.profile_id:
        st.info("Create or load a profile first.")
    else:
        st.markdown("### Generate Plan")
        with st.form("generate_plan_form"):
            plan_request = st.text_area(
                "Plan preferences",
                value="Generate and save a workout plan for me using my profile. Include strength plus cardio/conditioning where appropriate, and keep it practical and beginner-friendly.",
                help="Include details like session length, focus areas, injuries, schedule, or preferences."
            )
            generate_plan = st.form_submit_button("Generate Workout Plan")

            if generate_plan:
                try:
                    result = request_workout_plan_from_chat(
                        st.session_state.profile_id,
                        plan_request.strip()
                    )
                    st.session_state.chat_history.append({
                        "role": "assistant",
                        "content": result["answer"]
                    })
                    st.session_state.active_plan = get_latest_plan(st.session_state.profile_id)
                    st.session_state.active_day_index = 0
                    st.success("Workout plan generated and loaded.")
                    st.markdown(result["answer"])
                except Exception as e:
                    st.error(f"Failed to generate workout plan: {e}")

        st.markdown("### Load Saved Plan")
        if st.button("Load Active Plan"):
            try:
                st.session_state.active_plan = get_latest_plan(st.session_state.profile_id)
                st.session_state.active_day_index = 0
                st.success("Active plan loaded.")
            except Exception as e:
                st.error(f"Failed to load active plan: {e}")

        active_plan = st.session_state.get("active_plan")

        if active_plan:
            completed_exercises = sum(
                1
                for day in active_plan["days"]
                for exercise in day["exercises"]
                if exercise["is_completed"]
            )
            total_exercises = sum(len(day["exercises"]) for day in active_plan["days"])
            adherence_pct = round((completed_exercises / total_exercises) * 100) if total_exercises else 0

            st.markdown(f"### {active_plan['split']}")
            st.write(
                f"Goal: `{active_plan['goal']}` | Days / Week: `{active_plan['days_per_week']}` | "
                f"Completed: `{completed_exercises}/{total_exercises}` ({adherence_pct}%)"
            )
            day_options = [
                f"{idx + 1}. {day['day_name']} | {day['focus']}"
                for idx, day in enumerate(active_plan["days"])
            ]
            selected_day_label = st.radio(
                "Choose workout day",
                options=day_options,
                index=min(st.session_state.active_day_index, len(day_options) - 1),
                horizontal=True,
            )
            selected_day_index = day_options.index(selected_day_label)
            st.session_state.active_day_index = selected_day_index
            selected_day = active_plan["days"][selected_day_index]
            day_total = len(selected_day["exercises"])
            day_done = sum(1 for exercise in selected_day["exercises"] if exercise["is_completed"])

            nav_col1, nav_col2, nav_col3 = st.columns([1, 2, 1])
            with nav_col1:
                if st.button("Previous Day", disabled=selected_day_index == 0):
                    st.session_state.active_day_index = max(0, selected_day_index - 1)
                    st.rerun()
            with nav_col2:
                st.markdown(f"### {selected_day['day_name']}")
                st.caption(f"{selected_day['focus']} | {day_done}/{day_total} exercises completed")
                st.progress((day_done / day_total) if day_total else 0)
            with nav_col3:
                if st.button("Next Day", disabled=selected_day_index >= len(active_plan["days"]) - 1):
                    st.session_state.active_day_index = min(len(active_plan["days"]) - 1, selected_day_index + 1)
                    st.rerun()

            overview_rows = []
            for exercise in selected_day["exercises"]:
                overview_rows.append({
                    "Exercise": exercise["exercise_name"],
                    "Planned": f"{exercise['sets']} x {exercise['reps']}",
                    "Rest": f"{exercise['rest_seconds']}s" if exercise["rest_seconds"] else "Continuous",
                    "Done": "Yes" if exercise["is_completed"] else "No",
                })
            st.dataframe(overview_rows, use_container_width=True, hide_index=True)

            for exercise_idx, exercise in enumerate(selected_day["exercises"], start=1):
                status = "Completed" if exercise["is_completed"] else "Pending"
                with st.expander(f"{exercise_idx}. {exercise['exercise_name']} | {status}", expanded=False):
                    st.markdown(
                        f"**Plan:** {exercise['sets']} sets | {exercise['reps']} reps | "
                        f"{exercise['rest_seconds']}s rest" if exercise["rest_seconds"]
                        else f"**Plan:** {exercise['sets']} block | {exercise['reps']} | Continuous"
                    )
                    if exercise["notes"]:
                        st.caption(exercise["notes"])

                    form_key = f"exercise_form_{exercise['id']}"
                    with st.form(form_key):
                        actual_date = st.text_input(
                            "Workout Date (YYYY-MM-DD)",
                            value=str(date.today()),
                            key=f"date_{exercise['id']}"
                        )
                        col1, col2, col3 = st.columns(3)
                        with col1:
                            actual_sets = st.number_input(
                                "Actual Sets",
                                min_value=1,
                                max_value=20,
                                value=int(exercise["actual_sets"] or exercise["sets"]),
                                key=f"sets_{exercise['id']}"
                            )
                        with col2:
                            actual_reps = st.number_input(
                                "Actual Reps",
                                min_value=1,
                                max_value=100,
                                value=int(exercise["actual_reps"] or 10),
                                key=f"reps_{exercise['id']}"
                            )
                        with col3:
                            actual_weight = st.number_input(
                                "Actual Weight (kg)",
                                min_value=0.0,
                                max_value=500.0,
                                value=float(exercise["actual_weight_kg"] or 0.0),
                                key=f"weight_{exercise['id']}"
                            )

                        actual_difficulty = st.selectbox(
                            "Difficulty",
                            ["easy", "medium", "hard"],
                            index=["easy", "medium", "hard"].index(exercise["actual_difficulty"])
                            if exercise["actual_difficulty"] in ["easy", "medium", "hard"]
                            else 1,
                            key=f"difficulty_{exercise['id']}"
                        )
                        actual_notes = st.text_area(
                            "Notes",
                            value=exercise["notes"],
                            key=f"notes_{exercise['id']}"
                        )
                        is_completed = st.checkbox(
                            "Mark as completed",
                            value=exercise["is_completed"],
                            key=f"completed_{exercise['id']}"
                        )

                        save_progress = st.form_submit_button("Save Progress")
                        save_and_log = st.form_submit_button("Save Progress + Log Workout")

                        if save_progress or save_and_log:
                            try:
                                effective_completed = is_completed or save_and_log
                                progress_payload = {
                                    "is_completed": effective_completed,
                                    "actual_sets": actual_sets,
                                    "actual_reps": actual_reps,
                                    "actual_weight_kg": actual_weight,
                                    "actual_difficulty": actual_difficulty,
                                    "notes": actual_notes,
                                }
                                update_plan_exercise(exercise["id"], progress_payload)

                                if save_and_log:
                                    log_payload = {
                                        "user_id": st.session_state.profile_id,
                                        "date": actual_date,
                                        "exercise_name": exercise["exercise_name"],
                                        "sets_completed": actual_sets,
                                        "reps_completed": actual_reps,
                                        "weight_kg": actual_weight,
                                        "difficulty": actual_difficulty,
                                        "notes": actual_notes,
                                    }
                                    create_workout_log(log_payload)

                                st.session_state.active_plan = get_latest_plan(st.session_state.profile_id)
                                st.success("Exercise progress updated.")
                                if save_and_log:
                                    st.info("This exercise was automatically marked as completed when the workout log was created.")
                                    st.success("Workout log saved from the plan tracker.")
                            except Exception as e:
                                st.error(f"Failed to update progress: {e}")
        else:
            st.info("No active plan loaded yet. Ask the AI chat to create one, then load it here.")

# ----------------------------
# Logs Tab
# ----------------------------
with tab_logs:
    st.subheader("Daily Logs")
    st.caption("Capture training, recovery, and nutrition without switching between separate screens.")

    if not st.session_state.profile_id:
        st.info("Create or load a profile first.")
    else:
        log_workout_tab, log_checkin_tab, log_food_tab = st.tabs([
            "Workout",
            "Check-in",
            "Food",
        ])

        with log_workout_tab:
            st.markdown("### Workout")
            with st.form("workout_log_form"):
                workout_date = st.text_input("Date (YYYY-MM-DD)", value=str(date.today()))
                exercise_name = st.text_input("Exercise Name", value="")
                sets_completed = st.number_input("Sets Completed", min_value=1, max_value=20, value=3)
                reps_completed = st.number_input("Reps Completed", min_value=1, max_value=100, value=10)
                weight_used = st.number_input("Weight (kg)", min_value=0.0, max_value=500.0, value=12.5)
                difficulty = st.selectbox("Difficulty", ["easy", "medium", "hard"])
                notes = st.text_area("Notes", value="Felt good.")

                workout_submit = st.form_submit_button("Save Workout")

                if workout_submit:
                    try:
                        payload = {
                            "user_id": st.session_state.profile_id,
                            "date": workout_date,
                            "exercise_name": exercise_name,
                            "sets_completed": sets_completed,
                            "reps_completed": reps_completed,
                            "weight_kg": weight_used,
                            "difficulty": difficulty,
                            "notes": notes
                        }

                        create_workout_log(payload)
                        st.success("Workout log saved.")

                    except Exception as e:
                        st.error(f"Failed to save workout log: {e}")

        with log_checkin_tab:
            st.markdown("### Weekly Check-in")
            with st.form("checkin_form"):
                checkin_date = st.text_input("Date (YYYY-MM-DD)", value=str(date.today()))
                checkin_weight = st.number_input("Weight (kg)", min_value=30.0, max_value=300.0, value=64.5)
                waist_cm = st.number_input("Waist (cm)", min_value=30.0, max_value=300.0, value=78.0)
                energy_score = st.slider("Energy Score", 1, 10, 7)
                sleep_score = st.slider("Sleep Score", 1, 10, 6)
                adherence_score = st.slider("Adherence Score", 1, 10, 8)
                checkin_notes = st.text_area("Notes", value="Diet was good this week.")

                checkin_submit = st.form_submit_button("Save Check-in")

                if checkin_submit:
                    try:
                        payload = {
                            "user_id": st.session_state.profile_id,
                            "date": checkin_date,
                            "weight_kg": checkin_weight,
                            "waist_cm": waist_cm,
                            "energy_score": energy_score,
                            "sleep_score": sleep_score,
                            "adherence_score": adherence_score,
                            "notes": checkin_notes
                        }

                        create_checkin(payload)
                        st.success("Check-in saved.")

                    except Exception as e:
                        st.error(f"Failed to save check-in: {e}")

        with log_food_tab:
            st.markdown("### Smart Meal Estimator")
            st.caption("Describe a meal to estimate calories and macros before saving it.")
            with st.form("food_estimate_form"):
                meal_description = st.text_area(
                    "Describe your meal",
                    value="",
                    help="Example: 2 idlis with sambar and one spoon coconut chutney, plus tea with milk and sugar."
                )
                estimate_meal = st.form_submit_button("Estimate Meal")

                if estimate_meal:
                    try:
                        estimate = estimate_food_from_description(meal_description.strip())
                        st.session_state.food_draft = estimate
                        st.success("Estimated meal values loaded into the form below. Review and save.")
                    except Exception as e:
                        st.error(f"Failed to estimate meal: {e}")

            st.markdown("### Save Food Log")
            with st.form("food_log_form"):
                food_date = st.text_input("Date (YYYY-MM-DD)", value=str(date.today()))
                meal_type = st.selectbox("Meal Type", ["breakfast", "lunch", "dinner", "snack"])
                food_name = st.text_input("Food Name", value=st.session_state.food_draft["food_name"])
                calories = st.number_input("Calories", min_value=0, max_value=5000, value=int(st.session_state.food_draft["calories"]))
                col1, col2, col3 = st.columns(3)
                with col1:
                    protein_g = st.number_input("Protein (g)", min_value=0.0, max_value=500.0, value=float(st.session_state.food_draft["protein_g"]))
                with col2:
                    carbs_g = st.number_input("Carbs (g)", min_value=0.0, max_value=1000.0, value=float(st.session_state.food_draft["carbs_g"]))
                with col3:
                    fats_g = st.number_input("Fats (g)", min_value=0.0, max_value=500.0, value=float(st.session_state.food_draft["fats_g"]))
                food_notes = st.text_area("Notes", value=st.session_state.food_draft["notes"] or "")

                food_submit = st.form_submit_button("Save Food Log")

                if food_submit:
                    try:
                        payload = {
                            "user_id": st.session_state.profile_id,
                            "date": food_date,
                            "meal_type": meal_type,
                            "food_name": food_name,
                            "calories": calories,
                            "protein_g": protein_g,
                            "carbs_g": carbs_g,
                            "fats_g": fats_g,
                            "notes": food_notes,
                        }

                        create_food_log(payload)
                        st.success("Food log saved.")
                    except Exception as e:
                        st.error(f"Failed to save food log: {e}")
