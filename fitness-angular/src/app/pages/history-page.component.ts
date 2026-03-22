import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { ApiService } from '../core/api.service';
import { FoodLog, NutritionPlan, WorkoutLog } from '../core/api.models';
import { formatDisplayDate } from '../core/date.utils';
import { SessionService } from '../core/session.service';

type DailyHistory = {
  date: string;
  workouts: WorkoutLog[];
  foodLogs: FoodLog[];
  totalCalories: number;
  totalCaloriesBurned: number;
  netCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFats: number;
  totalFiber: number;
  totalSugar: number;
  totalSodium: number;
};

@Component({
  selector: 'app-history-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (!session.hasActiveProfile()) {
      <section class="empty-state">
        <p class="eyebrow">History</p>
        <h3>Select a profile to review past days.</h3>
        <p>You’ll be able to see previous workout entries and daily food totals in one place.</p>
      </section>
    } @else if (loading()) {
      <section class="empty-state">
        <p class="eyebrow">History</p>
        <h3>Loading previous days...</h3>
      </section>
    } @else if (error()) {
      <section class="empty-state error">
        <p class="eyebrow">History</p>
        <h3>Could not load history.</h3>
        <p>{{ error() }}</p>
      </section>
    } @else {
      <section class="history-layout">
        <article class="summary-panel">
          <p class="eyebrow">History Summary</p>
          <h3>Past workout and food review</h3>
          <div class="summary-grid">
            <div class="summary-card">
              <span>Days tracked</span>
              <strong>{{ dailyHistory().length }}</strong>
            </div>
            <div class="summary-card">
              <span>Workout entries</span>
              <strong>{{ workouts().length }}</strong>
            </div>
            <div class="summary-card">
              <span>Food entries</span>
              <strong>{{ foodLogs().length }}</strong>
            </div>
            <div class="summary-card">
              <span>Daily calorie target</span>
              <strong>{{ nutrition()?.target_calories || 'N/A' }}</strong>
            </div>
          </div>
        </article>

        <article class="history-panel">
          <p class="eyebrow">Previous Days</p>
          <h3>Daily review</h3>

          <div class="day-stack">
            @for (day of dailyHistory(); track day.date) {
              <section class="day-card">
                <div class="day-header">
                  <div>
                    <h4>{{ formatDate(day.date) }}</h4>
                    <p>
                      {{ day.workouts.length }} workout {{ day.workouts.length === 1 ? 'entry' : 'entries' }} ·
                      {{ day.foodLogs.length }} food {{ day.foodLogs.length === 1 ? 'entry' : 'entries' }}
                    </p>
                  </div>
	                  <span class="chip">
	                    {{ calorieDelta(day.totalCalories) }} vs target
	                  </span>
	                </div>

	                <div class="macro-row">
	                  <div class="macro-card">
	                    <span>Calories</span>
	                    <strong>{{ day.totalCalories }}</strong>
	                  </div>
	                  <div class="macro-card">
	                    <span>Burned</span>
	                    <strong>{{ day.totalCaloriesBurned }} kcal</strong>
	                  </div>
	                  <div class="macro-card">
	                    <span>Net</span>
	                    <strong>{{ day.netCalories }} kcal</strong>
	                  </div>
	                  <div class="macro-card">
	                    <span>Protein</span>
	                    <strong>{{ day.totalProtein }} g</strong>
	                  </div>
	                  <div class="macro-card">
	                    <span>Carbs</span>
	                    <strong>{{ day.totalCarbs }} g</strong>
	                  </div>
	                  <div class="macro-card">
	                    <span>Fats</span>
	                    <strong>{{ day.totalFats }} g</strong>
	                  </div>
	                  <div class="macro-card">
	                    <span>Fiber</span>
	                    <strong>{{ day.totalFiber }} g</strong>
	                  </div>
	                  <div class="macro-card">
	                    <span>Sugar</span>
	                    <strong>{{ day.totalSugar }} g</strong>
	                  </div>
	                  <div class="macro-card">
	                    <span>Sodium</span>
	                    <strong>{{ day.totalSodium }} mg</strong>
	                  </div>
	                </div>

	                <div class="detail-grid">
	                  <div>
	                    <h5>Workout log</h5>
                    @for (item of day.workouts; track item.id) {
                      <div class="detail-row">
                        <div>
                          <strong>{{ item.exercise_name }}</strong>
                          <p>{{ item.sets_completed }} x {{ item.reps_completed }} · {{ item.difficulty }}</p>
                        </div>
                        <span class="pill">{{ item.weight_kg }} kg · {{ item.calories_burned ?? 0 }} kcal</span>
                      </div>
                    } @empty {
                      <p class="empty-copy">No workouts logged for this date.</p>
                    }
	                  </div>

	                  <div>
	                    <h5>Food log</h5>
	                    @for (item of day.foodLogs; track item.id) {
	                      <div class="detail-row">
	                        <div>
	                          <strong>{{ item.food_name }}</strong>
	                          <p>
	                            {{ item.meal_type }} · {{ item.calories }} kcal ·
	                            {{ item.protein_g ?? 0 }}P / {{ item.carbs_g ?? 0 }}C / {{ item.fats_g ?? 0 }}F
	                          </p>
	                        </div>
	                        <span class="pill">{{ item.fiber_g ?? 0 }} fiber · {{ item.sodium_mg ?? 0 }} mg sodium</span>
	                      </div>
	                        @if (micronutrientPreview(item).length) {
	                          <p class="micro-copy">{{ micronutrientPreview(item).join(' · ') }}</p>
	                        }
	                    } @empty {
	                      <p class="empty-copy">No food logged for this date.</p>
	                    }

                      @if (micronutrientGroups(day).length) {
                        <div class="micro-group-stack">
                          @for (group of micronutrientGroups(day); track group.label) {
                            <section class="micro-group">
                              <div class="micro-group-header">
                                <h6>{{ group.label }}</h6>
                                <span>{{ group.items.length }}</span>
                              </div>
                              <div class="micro-pill-row">
                                @for (item of group.items; track item.key) {
                                  <span class="micro-pill">
                                    {{ formatMicronutrientLabel(item.key) }} {{ formatMicronutrientValue(item.key, item.value) }}
                                  </span>
                                }
                              </div>
                            </section>
                          }
                        </div>
                      }
	                  </div>
	                </div>
              </section>
            } @empty {
              <p class="empty-copy">No saved history yet.</p>
            }
          </div>
        </article>
      </section>
    }
  `,
  styles: `
    :host { display: block; }
    .history-layout { display: grid; gap: 20px; }
    .summary-panel, .history-panel, .empty-state {
      background: rgba(255,255,255,0.78);
      border: 1px solid rgba(118,139,127,0.16);
      border-radius: 26px;
      padding: 22px;
      box-shadow: 0 18px 40px rgba(24, 46, 37, 0.06);
    }
    .empty-state.error { border-color: rgba(217, 93, 57, 0.24); }
    .eyebrow { margin: 0 0 8px; font-size: 0.76rem; letter-spacing: 0.14em; text-transform: uppercase; color: #d06f1e; font-weight: 700; }
    h3, h4, h5, p { margin: 0; }
    h3 { font-size: 1.7rem; line-height: 1.08; letter-spacing: -0.04em; font-family: "Sora", "Avenir Next", sans-serif; }
    h4 { font-size: 1.15rem; color: #17382c; }
    h5 { font-size: 1rem; margin-bottom: 12px; color: #17382c; }
    .summary-grid, .macro-row, .detail-grid { display: grid; gap: 12px; }
    .summary-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); margin-top: 18px; }
    .summary-card, .macro-card, .detail-row, .day-card {
      border-radius: 18px;
      border: 1px solid rgba(118,139,127,0.12);
      background: rgba(248,250,249,0.9);
    }
    .summary-card, .macro-card { padding: 14px 16px; }
	    .summary-card span, .macro-card span, .day-header p, .detail-row p, .empty-copy { display: block; color: #687b73; }
      .micro-copy { margin: -2px 0 10px; color: #687b73; line-height: 1.5; }
	    .summary-card strong, .macro-card strong { display: block; margin-top: 8px; font-size: 1.4rem; letter-spacing: -0.04em; }
	    .day-stack { display: grid; gap: 16px; margin-top: 18px; }
	    .day-card { padding: 18px; }
	    .day-header, .detail-row { display: flex; justify-content: space-between; gap: 16px; align-items: center; }
	    .macro-row { grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); margin-top: 16px; }
	    .detail-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); margin-top: 16px; }
	    .detail-row { padding: 14px 16px; margin-bottom: 10px; align-items: flex-start; }
      .micro-group-stack { display: grid; gap: 10px; margin-top: 10px; }
      .micro-group {
        padding: 12px 14px; border-radius: 16px; background: rgba(248,250,249,0.9); border: 1px solid rgba(118,139,127,0.12);
      }
      .micro-group-header { display: flex; justify-content: space-between; gap: 12px; align-items: center; margin-bottom: 10px; }
      .micro-group-header h6 { margin: 0; font-size: 0.92rem; color: #17382c; }
      .micro-group-header span { color: #687b73; font-weight: 700; font-size: 0.82rem; }
      .micro-pill-row { display: flex; flex-wrap: wrap; gap: 8px; }
      .micro-pill {
        display: inline-flex; border-radius: 999px; padding: 7px 10px; font-size: 0.8rem; font-weight: 700;
        background: rgba(45,122,88,0.08); color: #276d50;
      }
	    .chip, .pill {
	      border-radius: 999px; padding: 8px 12px; font-size: 0.82rem; font-weight: 700;
	      background: rgba(45,122,88,0.1); color: #276d50;
    }
    @media (max-width: 900px) {
	      .summary-grid, .macro-row, .detail-grid { grid-template-columns: 1fr; }
	      .day-header, .detail-row { flex-direction: column; align-items: flex-start; }
	    }
	  `
})
export class HistoryPageComponent {
  protected readonly session = inject(SessionService);
  private readonly api = inject(ApiService);

  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly workouts = signal<WorkoutLog[]>([]);
  protected readonly foodLogs = signal<FoodLog[]>([]);
  protected readonly nutrition = signal<NutritionPlan | null>(null);

  protected readonly dailyHistory = computed<DailyHistory[]>(() => {
    const dayMap = new Map<string, DailyHistory>();

    for (const workout of this.workouts()) {
	      const existing = dayMap.get(workout.date) ?? {
	        date: workout.date,
	        workouts: [],
	        foodLogs: [],
	        totalCalories: 0,
	        totalCaloriesBurned: 0,
	        netCalories: 0,
	        totalProtein: 0,
	        totalCarbs: 0,
	        totalFats: 0,
          totalFiber: 0,
          totalSugar: 0,
          totalSodium: 0,
	      };
	      existing.workouts.push(workout);
        existing.totalCaloriesBurned += Math.round(workout.calories_burned ?? 0);
        existing.netCalories = existing.totalCalories - existing.totalCaloriesBurned;
	      dayMap.set(workout.date, existing);
	    }

	    for (const food of this.foodLogs()) {
	      const existing = dayMap.get(food.date) ?? {
	        date: food.date,
	        workouts: [],
	        foodLogs: [],
	        totalCalories: 0,
	        totalCaloriesBurned: 0,
	        netCalories: 0,
	        totalProtein: 0,
	        totalCarbs: 0,
	        totalFats: 0,
          totalFiber: 0,
          totalSugar: 0,
          totalSodium: 0,
	      };
	      existing.foodLogs.push(food);
	      existing.totalCalories += food.calories;
        existing.netCalories = existing.totalCalories - existing.totalCaloriesBurned;
	      existing.totalProtein += food.protein_g ?? 0;
	      existing.totalCarbs += food.carbs_g ?? 0;
	      existing.totalFats += food.fats_g ?? 0;
        existing.totalFiber += food.fiber_g ?? 0;
        existing.totalSugar += food.sugar_g ?? 0;
        existing.totalSodium += food.sodium_mg ?? 0;
	      dayMap.set(food.date, existing);
	    }

    return Array.from(dayMap.values()).sort((a, b) => b.date.localeCompare(a.date));
  });

  constructor() {
    effect(() => {
      const profileId = this.session.activeProfileId();
      const refreshVersion = this.session.dashboardRefreshVersion();
      void refreshVersion;

      if (!profileId) {
        this.workouts.set([]);
        this.foodLogs.set([]);
        this.nutrition.set(null);
        this.error.set('');
        return;
      }

      void this.loadHistory(profileId);
    });
  }

  protected formatDate(dateText: string): string {
    return formatDisplayDate(dateText);
  }

  protected calorieDelta(totalCalories: number): string {
    const target = this.nutrition()?.target_calories ?? 0;
    if (!target) {
      return 'No target';
    }
    const delta = Math.round(totalCalories - target);
    return `${delta > 0 ? '+' : ''}${delta} kcal`;
  }

  protected micronutrientPreview(item: FoodLog): string[] {
    return Object.entries(item.micronutrients ?? {})
      .slice(0, 4)
      .map(([key, value]) => `${this.formatMicronutrientLabel(key)} ${this.formatMicronutrientValue(key, value)}`);
  }

  protected micronutrientGroups(day: DailyHistory): Array<{
    label: string;
    items: Array<{ key: string; value: number }>;
  }> {
    const grouped = new Map<string, Array<{ key: string; value: number }>>();

    for (const log of day.foodLogs) {
      for (const [key, value] of Object.entries(log.micronutrients ?? {})) {
        const label = this.getMicronutrientGroup(key);
        const existing = grouped.get(label) ?? [];
        existing.push({ key, value });
        grouped.set(label, existing);
      }
    }

    return ['Vitamins', 'Minerals', 'Other']
      .map((label) => ({ label, items: grouped.get(label) ?? [] }))
      .filter((group) => group.items.length > 0);
  }

  private async loadHistory(profileId: string): Promise<void> {
    this.loading.set(true);
    this.error.set('');

    try {
      const [summary, workouts, foodLogs] = await Promise.all([
        firstValueFrom(this.api.getProfileSummary(profileId)),
        firstValueFrom(this.api.getWorkoutLogs(profileId)),
        firstValueFrom(this.api.getFoodLogs(profileId)),
      ]);
      this.nutrition.set(await firstValueFrom(this.api.getNutritionPlan(summary.profile)));
      this.workouts.set(workouts.sort((a, b) => b.date.localeCompare(a.date)));
      this.foodLogs.set(foodLogs.sort((a, b) => b.date.localeCompare(a.date)));
    } catch (error) {
      this.error.set(this.getErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  private getErrorMessage(error: unknown): string {
    if (typeof error === 'object' && error && 'message' in error) {
      return String(error.message);
    }

    return 'Unexpected error while loading history.';
  }

  protected formatMicronutrientLabel(key: string): string {
    return key
      .replace(/_/g, ' ')
      .replace(/\bmg\b/gi, '(mg)')
      .replace(/\bmcg\b/gi, '(mcg)')
      .replace(/\bg\b/gi, '(g)');
  }

  protected formatMicronutrientValue(key: string, value: number): string {
    const rounded = value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
    if (key.endsWith('_mg')) {
      return `${rounded} mg`;
    }
    if (key.endsWith('_mcg')) {
      return `${rounded} mcg`;
    }
    if (key.endsWith('_g')) {
      return `${rounded} g`;
    }
    return String(rounded);
  }

  private getMicronutrientGroup(key: string): string {
    if (key.startsWith('vitamin_') || key.includes('folate') || key.includes('niacin') || key.includes('riboflavin') || key.includes('thiamin')) {
      return 'Vitamins';
    }
    if (
      key.includes('calcium') ||
      key.includes('iron') ||
      key.includes('magnesium') ||
      key.includes('potassium') ||
      key.includes('zinc') ||
      key.includes('selenium') ||
      key.includes('phosphorus') ||
      key.includes('iodine') ||
      key.includes('copper') ||
      key.includes('manganese')
    ) {
      return 'Minerals';
    }
    return 'Other';
  }
}
