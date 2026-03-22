export interface UserProfileCreate {
  name: string;
  age: number;
  gender: string;
  height_cm: number;
  weight_kg: number;
  goal: 'lose_fat' | 'gain_muscle' | 'maintain';
  activity_level: 'low' | 'moderate' | 'high';
  diet_type: 'veg' | 'non_veg' | 'vegan';
  training_days_per_week: number;
  equipment: string[];
  limitations: string[];
}

export interface UserProfile extends UserProfileCreate {
  id: string;
}

export interface WorkoutLog {
  id: string;
  user_id: string;
  date: string;
  exercise_name: string;
  sets_completed: number;
  reps_completed: number;
  weight_kg: number;
  calories_burned?: number | null;
  difficulty: string;
  notes?: string | null;
}

export interface WorkoutLogCreate {
  user_id: string;
  date: string;
  exercise_name: string;
  sets_completed: number;
  reps_completed: number;
  weight_kg: number;
  calories_burned?: number | null;
  difficulty: string;
  notes?: string | null;
}

export interface Checkin {
  id: string;
  user_id: string;
  date: string;
  weight_kg: number;
  waist_cm?: number | null;
  energy_score: number;
  sleep_score: number;
  adherence_score: number;
  notes?: string | null;
}

export interface CheckinCreate {
  user_id: string;
  date: string;
  weight_kg: number;
  waist_cm?: number | null;
  energy_score: number;
  sleep_score: number;
  adherence_score: number;
  notes?: string | null;
}

export interface FoodLogCreate {
  user_id: string;
  date: string;
  meal_type: string;
  food_name: string;
  calories: number;
  protein_g?: number | null;
  carbs_g?: number | null;
  fats_g?: number | null;
  fiber_g?: number | null;
  sugar_g?: number | null;
  sodium_mg?: number | null;
  micronutrients?: Record<string, number> | null;
  notes?: string | null;
}

export interface FoodLog extends FoodLogCreate {
  id: string;
}

export interface ProfileSummary {
  profile: UserProfile;
  recent_workouts: WorkoutLog[];
  recent_checkins: Checkin[];
  recent_food_logs: FoodLog[];
}

export interface NutritionPlan {
  goal: string;
  maintenance_calories: number;
  target_calories: number;
  protein_g: number;
  fats_g: number;
  carbs_g: number;
  guidance: string[];
}

export interface WorkoutPlanExercise {
  id: string;
  exercise_name: string;
  sets: number;
  reps: string;
  rest_seconds: number;
  notes: string;
  is_completed: boolean;
  actual_sets?: number | null;
  actual_reps?: number | null;
  actual_weight_kg?: number | null;
  actual_difficulty?: string | null;
}

export interface WorkoutPlanExerciseProgressUpdate {
  is_completed: boolean;
  actual_sets?: number | null;
  actual_reps?: number | null;
  actual_weight_kg?: number | null;
  actual_difficulty?: string | null;
  notes?: string | null;
}

export interface WorkoutPlanDay {
  id: string;
  day_name: string;
  focus: string;
  exercises: WorkoutPlanExercise[];
}

export interface WorkoutPlan {
  id: string;
  user_id: string;
  split: string;
  days_per_week: number;
  goal: string;
  status: string;
  days: WorkoutPlanDay[];
}

export interface ChatResponse {
  answer: string;
  created_profile_id?: string | null;
  pending_profile?: Record<string, unknown> | null;
  missing_fields?: string[] | null;
}

export interface FoodEstimate {
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fats_g: number;
  fiber_g?: number | null;
  sugar_g?: number | null;
  sodium_mg?: number | null;
  micronutrients?: Record<string, number> | null;
  confidence?: string | null;
  assumptions?: string[] | null;
  notes?: string | null;
}

export interface FoodPhotoEstimateRequest {
  profile_id?: string | null;
  date: string;
  meal_type: string;
  description: string;
  portion_hint?: string | null;
  amount_eaten: 'all' | 'most' | 'half' | 'small_taste';
  meal_source: 'homemade' | 'restaurant' | 'packaged' | 'buffet';
  cooking_method?: string | null;
  visible_ingredients: string[];
  hidden_additions: string[];
  packaged_label_details?: string | null;
  photo_count: number;
}
