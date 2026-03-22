from sqlalchemy import Column, String, Integer, Float, Text
from app.db.database import Base


class UserProfileModel(Base):
    __tablename__ = "user_profiles"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    age = Column(Integer, nullable=False)
    gender = Column(String, nullable=False)
    height_cm = Column(Float, nullable=False)
    weight_kg = Column(Float, nullable=False)
    goal = Column(String, nullable=False)
    activity_level = Column(String, nullable=False)
    diet_type = Column(String, nullable=False)
    training_days_per_week = Column(Integer, nullable=False)
    equipment = Column(Text, nullable=False)     # store comma-separated for now
    limitations = Column(Text, nullable=True)    # store comma-separated for now