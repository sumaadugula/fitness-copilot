from sqlalchemy import Column, String, Integer, Float, Text, Boolean, ForeignKey
from sqlalchemy.orm import relationship

from app.db.database import Base


class WorkoutPlanModel(Base):
    __tablename__ = "workout_plans"

    id = Column(String, primary_key=True, index=True)
    user_id = Column(String, nullable=False, index=True)
    split = Column(String, nullable=False)
    days_per_week = Column(Integer, nullable=False)
    goal = Column(String, nullable=False)
    status = Column(String, nullable=False, default="active")

    days = relationship("WorkoutPlanDayModel", back_populates="plan", cascade="all, delete-orphan")


class WorkoutPlanDayModel(Base):
    __tablename__ = "workout_plan_days"

    id = Column(String, primary_key=True, index=True)
    plan_id = Column(String, ForeignKey("workout_plans.id"), nullable=False, index=True)
    day_name = Column(String, nullable=False)
    focus = Column(String, nullable=False)

    plan = relationship("WorkoutPlanModel", back_populates="days")
    exercises = relationship("WorkoutPlanExerciseModel", back_populates="day", cascade="all, delete-orphan")


class WorkoutPlanExerciseModel(Base):
    __tablename__ = "workout_plan_exercises"

    id = Column(String, primary_key=True, index=True)
    plan_day_id = Column(String, ForeignKey("workout_plan_days.id"), nullable=False, index=True)

    exercise_name = Column(String, nullable=False)
    sets = Column(Integer, nullable=False)
    reps = Column(String, nullable=False)
    rest_seconds = Column(Integer, nullable=False)
    notes = Column(Text, nullable=True)

    is_completed = Column(Boolean, nullable=False, default=False)
    actual_sets = Column(Integer, nullable=True)
    actual_reps = Column(Integer, nullable=True)
    actual_weight_kg = Column(Float, nullable=True)
    actual_difficulty = Column(String, nullable=True)

    day = relationship("WorkoutPlanDayModel", back_populates="exercises")