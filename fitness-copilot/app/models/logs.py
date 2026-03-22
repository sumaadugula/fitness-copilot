from sqlalchemy import Column, String, Integer, Float, Text, JSON
from app.db.database import Base


class WorkoutLogModel(Base):
    __tablename__ = "workout_logs"

    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, nullable=False, index=True)
    date = Column(String, nullable=False)
    exercise_name = Column(String, nullable=False)
    sets_completed = Column(Integer, nullable=False)
    reps_completed = Column(Integer, nullable=False)
    weight_kg = Column(Float, nullable=False)
    calories_burned = Column(Float, nullable=True)
    difficulty = Column(String, nullable=False)
    notes = Column(Text, nullable=True)


class CheckinModel(Base):
    __tablename__ = "checkins"

    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, nullable=False, index=True)
    date = Column(String, nullable=False)
    weight_kg = Column(Float, nullable=False)
    waist_cm = Column(Float, nullable=True)
    energy_score = Column(Integer, nullable=False)
    sleep_score = Column(Integer, nullable=False)
    adherence_score = Column(Integer, nullable=False)
    notes = Column(Text, nullable=True)


class FoodLogModel(Base):
    __tablename__ = "food_logs"

    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, nullable=False, index=True)
    date = Column(String, nullable=False, index=True)
    meal_type = Column(String, nullable=False)
    food_name = Column(String, nullable=False)
    calories = Column(Integer, nullable=False)
    protein_g = Column(Float, nullable=True)
    carbs_g = Column(Float, nullable=True)
    fats_g = Column(Float, nullable=True)
    fiber_g = Column(Float, nullable=True)
    sugar_g = Column(Float, nullable=True)
    sodium_mg = Column(Float, nullable=True)
    micronutrients = Column(JSON, nullable=True)
    notes = Column(Text, nullable=True)
