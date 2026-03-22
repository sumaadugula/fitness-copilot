def get_tools():
    return [
        {
            "type": "function",
            "name": "get_profile_summary",
            "description": "Fetch the saved user profile and recent activity using a profile_id.",
            "parameters": {
                "type": "object",
                "properties": {
                    "profile_id": {
                        "type": "string",
                        "description": "The user's profile ID"
                    }
                },
                "required": ["profile_id"],
                "additionalProperties": False
            }
        },
        {
            "type": "function",
            "name": "create_profile",
            "description": "Create a new user profile when the user provides enough profile details in chat.",
            "parameters": {
                "type": "object",
                "properties": {
                    "profile": {
                        "type": "object",
                        "properties": {
                            "name": {"type": "string"},
                            "age": {"type": "integer"},
                            "gender": {"type": "string", "enum": ["female", "male"]},
                            "height_cm": {"type": "number"},
                            "weight_kg": {"type": "number"},
                            "goal": {"type": "string", "enum": ["lose_fat", "gain_muscle", "maintain"]},
                            "activity_level": {"type": "string", "enum": ["low", "moderate", "high"]},
                            "diet_type": {"type": "string", "enum": ["veg", "non_veg", "vegan"]},
                            "training_days_per_week": {"type": "integer"},
                            "equipment": {
                                "type": "array",
                                "items": {"type": "string"}
                            },
                            "limitations": {
                                "type": "array",
                                "items": {"type": "string"}
                            }
                        },
                        "required": [
                            "name",
                            "age",
                            "gender",
                            "height_cm",
                            "weight_kg",
                            "goal",
                            "activity_level",
                            "diet_type",
                            "training_days_per_week",
                            "equipment"
                        ],
                        "additionalProperties": False
                    }
                },
                "required": ["profile"],
                "additionalProperties": False
            }
        },
        # {
        #     "type": "function",
        #     "name": "generate_workout_plan",
        #     "description": "Generate a workout plan from a complete user profile.",
        #     "parameters": {
        #         "type": "object",
        #         "properties": {
        #             "profile": {
        #                 "type": "object",
        #                 "properties": {
        #                     "id": {"type": "string"},
        #                     "name": {"type": "string"},
        #                     "age": {"type": "integer"},
        #                     "gender": {"type": "string"},
        #                     "height_cm": {"type": "number"},
        #                     "weight_kg": {"type": "number"},
        #                     "goal": {"type": "string"},
        #                     "activity_level": {"type": "string"},
        #                     "diet_type": {"type": "string"},
        #                     "training_days_per_week": {"type": "integer"},
        #                     "equipment": {
        #                         "type": "array",
        #                         "items": {"type": "string"}
        #                     },
        #                     "limitations": {
        #                         "type": "array",
        #                         "items": {"type": "string"}
        #                     }
        #                 },
        #                 "required": [
        #                     "name",
        #                     "age",
        #                     "gender",
        #                     "height_cm",
        #                     "weight_kg",
        #                     "goal",
        #                     "activity_level",
        #                     "diet_type",
        #                     "training_days_per_week",
        #                     "equipment"
        #                 ],
        #                 "additionalProperties": True
        #             }
        #         },
        #         "required": ["profile"],
        #         "additionalProperties": False
        #     }
        # },
        # {
        #     "type": "function",
        #     "name": "calculate_nutrition",
        #     "description": "Calculate calories and macros from a complete user profile.",
        #     "parameters": {
        #         "type": "object",
        #         "properties": {
        #             "profile": {
        #                 "type": "object",
        #                 "properties": {
        #                     "id": {"type": "string"},
        #                     "name": {"type": "string"},
        #                     "age": {"type": "integer"},
        #                     "gender": {"type": "string"},
        #                     "height_cm": {"type": "number"},
        #                     "weight_kg": {"type": "number"},
        #                     "goal": {"type": "string"},
        #                     "activity_level": {"type": "string"},
        #                     "diet_type": {"type": "string"},
        #                     "training_days_per_week": {"type": "integer"},
        #                     "equipment": {
        #                         "type": "array",
        #                         "items": {"type": "string"}
        #                     },
        #                     "limitations": {
        #                         "type": "array",
        #                         "items": {"type": "string"}
        #                     }
        #                 },
        #                 "required": [
        #                     "name",
        #                     "age",
        #                     "gender",
        #                     "height_cm",
        #                     "weight_kg",
        #                     "goal",
        #                     "activity_level",
        #                     "diet_type",
        #                     "training_days_per_week",
        #                     "equipment"
        #                 ],
        #                 "additionalProperties": True
        #             }
        #         },
        #         "required": ["profile"],
        #         "additionalProperties": False
        #     }
        # },
        {
            "type": "function",
            "name": "create_workout_log",
            "description": "Save a completed workout log when the user describes a workout they performed.",
            "parameters": {
                "type": "object",
                "properties": {
                    "workout_log": {
                        "type": "object",
                        "properties": {
                            "user_id": {"type": "string"},
                            "date": {"type": "string"},
                            "exercise_name": {"type": "string"},
                            "sets_completed": {"type": "integer"},
                            "reps_completed": {"type": "integer"},
                            "weight_kg": {"type": "number"},
                            "difficulty": {"type": "string", "enum": ["easy", "medium", "hard"]},
                            "notes": {"type": "string"}
                        },
                        "required": [
                            "user_id",
                            "date",
                            "exercise_name",
                            "sets_completed",
                            "reps_completed",
                            "weight_kg",
                            "difficulty"
                        ],
                        "additionalProperties": False
                    }
                },
                "required": ["workout_log"],
                "additionalProperties": False
            }
        },
        {
            "type": "function",
            "name": "generate_and_save_ai_workout_plan",
            "description": "Generate a personalized workout plan with AI for an existing profile and save it as the active plan.",
            "parameters": {
                "type": "object",
                "properties": {
                    "profile_id": {
                        "type": "string",
                        "description": "The user's profile ID"
                    },
                    "request_context": {
                        "type": "string",
                        "description": "Optional user preferences for the plan request, such as focus areas, session length, or constraints."
                    }
                },
                "required": ["profile_id"],
                "additionalProperties": False
            }
        }
    ]
