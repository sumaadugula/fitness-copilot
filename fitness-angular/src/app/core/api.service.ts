import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

import {
  ChatResponse,
  Checkin,
  CheckinCreate,
  FoodEstimate,
  FoodPhotoEstimateRequest,
  FoodLog,
  FoodLogCreate,
  NutritionPlan,
  ProfileSummary,
  UserProfile,
  UserProfileCreate,
  WorkoutLog,
  WorkoutLogCreate,
  WorkoutPlan,
  WorkoutPlanExercise,
  WorkoutPlanExerciseProgressUpdate,
} from './api.models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly coreApiBaseUrl = environment.coreApiBaseUrl;
  private readonly aiApiBaseUrl = environment.aiApiBaseUrl;

  getProfiles(): Observable<UserProfile[]> {
    return this.http.get<UserProfile[]>(`${this.coreApiBaseUrl}/api/profiles/`);
  }

  createProfile(payload: UserProfileCreate): Observable<UserProfile> {
    return this.http.post<UserProfile>(`${this.coreApiBaseUrl}/api/profiles/`, payload);
  }

  deleteProfile(profileId: string): Observable<{ success: boolean; deleted_profile_id: string }> {
    return this.http.delete<{ success: boolean; deleted_profile_id: string }>(
      `${this.coreApiBaseUrl}/api/profiles/${profileId}`
    );
  }

  getProfileSummary(profileId: string): Observable<ProfileSummary> {
    return this.http.get<ProfileSummary>(`${this.coreApiBaseUrl}/api/profiles/${profileId}/summary`);
  }

  getNutritionPlan(profile: UserProfileCreate): Observable<NutritionPlan> {
    return this.http.post<NutritionPlan>(`${this.coreApiBaseUrl}/api/nutrition/calculate`, profile);
  }

  getLatestPlan(profileId: string): Observable<WorkoutPlan> {
    return this.http.get<WorkoutPlan>(`${this.coreApiBaseUrl}/api/plans/user/${profileId}/latest`);
  }

  sendChat(
    message: string,
    profileId?: string | null,
    pendingProfile?: Record<string, unknown> | null
  ): Observable<ChatResponse> {
    return this.http.post<ChatResponse>(`${this.aiApiBaseUrl}/api/chat/`, {
      message,
      profile_id: profileId || null,
      pending_profile: pendingProfile ?? {},
    });
  }

  estimateFood(description: string): Observable<FoodEstimate> {
    return this.http.post<FoodEstimate>(`${this.aiApiBaseUrl}/api/chat/estimate-food`, { description });
  }

  estimateFoodFromPhotos(
    payload: FoodPhotoEstimateRequest,
    photos: File[]
  ): Observable<FoodEstimate> {
    const formData = new FormData();
    formData.append('date', payload.date);
    formData.append('meal_type', payload.meal_type);
    formData.append('description', payload.description);
    formData.append('meal_source', payload.meal_source);
    formData.append('amount_eaten', payload.amount_eaten);
    if (payload.profile_id) {
      formData.append('profile_id', payload.profile_id);
    }
    if (payload.portion_hint) {
      formData.append('portion_hint', payload.portion_hint);
    }
    if (payload.cooking_method) {
      formData.append('cooking_method', payload.cooking_method);
    }
    if (payload.packaged_label_details) {
      formData.append('packaged_label_details', payload.packaged_label_details);
    }
    formData.append('visible_ingredients', JSON.stringify(payload.visible_ingredients));
    formData.append('hidden_additions', JSON.stringify(payload.hidden_additions));
    for (const photo of photos) {
      formData.append('photos', photo, photo.name);
    }

    return this.http.post<FoodEstimate>(`${this.aiApiBaseUrl}/api/chat/estimate-food-photo`, formData);
  }

  saveFoodLog(payload: FoodLogCreate): Observable<FoodLog> {
    return this.http.post<FoodLog>(`${this.coreApiBaseUrl}/api/logs/food`, payload);
  }

  getFoodLogs(profileId: string): Observable<FoodLog[]> {
    return this.http.get<FoodLog[]>(`${this.coreApiBaseUrl}/api/logs/food`, {
      params: { user_id: profileId },
    });
  }

  saveWorkoutLog(payload: WorkoutLogCreate): Observable<WorkoutLog> {
    return this.http.post<WorkoutLog>(`${this.coreApiBaseUrl}/api/logs/workout`, payload);
  }

  saveCheckin(payload: CheckinCreate): Observable<Checkin> {
    return this.http.post<Checkin>(`${this.coreApiBaseUrl}/api/logs/checkin`, payload);
  }

  getWorkoutLogs(profileId: string): Observable<WorkoutLog[]> {
    return this.http.get<WorkoutLog[]>(`${this.coreApiBaseUrl}/api/logs/workout`, {
      params: { user_id: profileId },
    });
  }

  getCheckins(profileId: string): Observable<Checkin[]> {
    return this.http.get<Checkin[]>(`${this.coreApiBaseUrl}/api/logs/checkin`, {
      params: { user_id: profileId },
    });
  }

  updatePlanExercise(
    exerciseId: string,
    payload: WorkoutPlanExerciseProgressUpdate
  ): Observable<WorkoutPlanExercise> {
    return this.http.put<WorkoutPlanExercise>(
      `${this.coreApiBaseUrl}/api/plans/exercises/${exerciseId}`,
      payload
    );
  }
}
