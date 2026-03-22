import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ApiService } from '../core/api.service';
import { Checkin, FoodLog, NutritionPlan, ProfileSummary, WorkoutLog, WorkoutPlan } from '../core/api.models';
import { formatDisplayDate, getLocalDateKey, normalizeDateKey } from '../core/date.utils';
import { SessionService } from '../core/session.service';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    @if (!session.hasActiveProfile()) {
      <section class="empty-state">
        <p class="eyebrow">Dashboard</p>
        <h3>Select or create a profile first.</h3>
        <p>The dashboard will load your plan, nutrition targets, and latest logs for the active profile.</p>
      </section>
    } @else if (loading()) {
      <section class="empty-state">
        <p class="eyebrow">Dashboard</p>
        <h3>Loading your latest fitness snapshot...</h3>
      </section>
    } @else if (error()) {
      <section class="empty-state error">
        <p class="eyebrow">Dashboard</p>
        <h3>Could not load dashboard data.</h3>
        <p>{{ error() }}</p>
      </section>
    } @else if (summary()) {
      <section class="page-grid">
        <article class="hero-card">
          <div class="hero-top">
            <div>
              <p class="eyebrow">Today</p>
              <h3>{{ plan()?.split || 'Personalized fitness overview' }}</h3>
            </div>
            <span class="chip">{{ adherencePercent() }}% adherence</span>
          </div>

          <p class="lede">
            Goal: {{ formatLabel(summary()!.profile.goal) }} ·
            {{ summary()!.profile.training_days_per_week }} training days/week ·
            Daily target: {{ nutrition()?.target_calories || 'N/A' }} kcal
          </p>

          <div class="cta-row">
            <a routerLink="/logs" class="primary-button">Track Today</a>
            <a routerLink="/food" class="ghost-button">Review Food Log</a>
            <a routerLink="/plan" class="ghost-button">Open Plan</a>
          </div>

          <div class="summary-strip">
            <div class="strip-item">
              <span>Today net</span>
              <strong>{{ todayNetCalories() }}</strong>
              <small>{{ caloriesDeltaToday() }} vs target</small>
            </div>
            <div class="strip-item">
              <span>Today burn</span>
              <strong>{{ todayCaloriesBurned() }}</strong>
              <small>{{ todayWorkoutCount() }} workouts logged</small>
            </div>
            <div class="strip-item">
              <span>This week net</span>
              <strong>{{ weeklyNetCalories() }}</strong>
              <small>{{ weeklyCaloriesDelta() }} vs weekly target</small>
            </div>
            <div class="strip-item">
              <span>This week burn</span>
              <strong>{{ weeklyCaloriesBurned() }}</strong>
              <small>{{ weeklyWorkoutCount() }} workout days</small>
            </div>
          </div>
        </article>

        <article class="panel compact-panel">
          <div class="panel-header">
            <div>
              <p class="eyebrow">Daily Targets</p>
              <h3>Food and protein</h3>
            </div>
          </div>

          <div class="metric-grid compact-grid">
            <div class="metric-card">
              <span>Net calories</span>
              <strong>{{ todayNetCalories() }} / {{ nutrition()?.target_calories || 'N/A' }}</strong>
              <small>{{ caloriesProgressText() }}</small>
            </div>
            <div class="metric-card">
              <span>Protein</span>
              <strong>{{ todayProtein() }} g / {{ nutrition()?.protein_g || 'N/A' }} g</strong>
              <small>{{ proteinProgressText() }}</small>
            </div>
          </div>
        </article>

        <article class="panel compact-panel">
          <div class="panel-header">
            <div>
              <p class="eyebrow">Weekly Overview</p>
              <h3>Momentum at a glance</h3>
            </div>
          </div>

          <div class="metric-grid compact-grid">
            <div class="metric-card">
              <span>Plan progress</span>
              <strong>{{ completedExercises() }}/{{ totalExercises() || 0 }}</strong>
              <small>Exercises completed</small>
            </div>
            <div class="metric-card">
              <span>Food entries</span>
              <strong>{{ foodLogs().length }}</strong>
              <small>Recent food logs</small>
            </div>
            <div class="metric-card">
              <span>Workout logs</span>
              <strong>{{ workoutLogs().length }}</strong>
              <small>Recent workout logs</small>
            </div>
            <div class="metric-card">
              <span>Check-ins</span>
              <strong>{{ checkins().length }}</strong>
              <small>Recent recovery entries</small>
            </div>
          </div>
        </article>

        <article class="panel progress-panel">
          <div class="panel-header">
            <div>
              <p class="eyebrow">Progress</p>
              <h3>Day-wise and weekly target view</h3>
            </div>
          </div>

          <div class="stack">
            <div class="progress-row">
              <div class="progress-copy">
                <span>Today calories</span>
                <strong>{{ todayNetCalories() }} / {{ nutrition()?.target_calories || 'N/A' }}</strong>
              </div>
              <div class="progress-track">
                <div class="progress-fill" [style.width.%]="todayCaloriePercent()"></div>
              </div>
            </div>
            <div class="progress-row">
              <div class="progress-copy">
                <span>This week net calories</span>
                <strong>{{ weeklyNetCalories() }} / {{ weeklyCalorieTarget() || 'N/A' }}</strong>
              </div>
              <div class="progress-track">
                <div class="progress-fill" [style.width.%]="weeklyCaloriePercent()"></div>
              </div>
            </div>
            <div class="progress-row">
              <div class="progress-copy">
                <span>Plan adherence</span>
                <strong>{{ adherencePercent() }}%</strong>
              </div>
              <div class="progress-track">
                <div class="progress-fill" [style.width.%]="adherencePercent()"></div>
              </div>
            </div>
          </div>
        </article>

        <article class="panel logs-panel">
          <div class="panel-header">
            <div>
              <p class="eyebrow">Recent Logs</p>
              <h3>Workout and food activity</h3>
            </div>
          </div>

          <div class="list-grid">
            <div class="list-column">
              <h4>Workout log</h4>
              @for (item of recentWorkoutLogs(); track item.id) {
                <div class="list-row">
                  <div>
                    <strong>{{ item.exercise_name }}</strong>
                    <p>{{ formatDateLabel(item.date) }} · {{ item.sets_completed }} x {{ item.reps_completed }}</p>
                  </div>
                  <span class="pill">{{ item.weight_kg }} kg · {{ item.calories_burned ?? 0 }} kcal</span>
                </div>
              } @empty {
                <p class="empty-copy">No workouts logged yet.</p>
              }
            </div>

            <div class="list-column">
              <h4>Food log</h4>
              @for (item of recentFoodLogs(); track item.id) {
                <div class="list-row">
                  <div>
                    <strong>{{ item.food_name }}</strong>
                    <p>{{ formatDateLabel(item.date) }} · {{ item.meal_type }}</p>
                  </div>
                  <span class="pill">{{ item.calories }} kcal</span>
                </div>
              } @empty {
                <p class="empty-copy">No food entries logged yet.</p>
              }
            </div>
          </div>
        </article>
      </section>
    }
  `,
  styles: `
    :host { display: block; }
    .page-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 20px; }
    .hero-card, .panel, .empty-state {
      background: rgba(255, 255, 255, 0.78);
      border: 1px solid rgba(118, 139, 127, 0.16);
      border-radius: 26px;
      padding: 22px;
      box-shadow: 0 18px 40px rgba(24, 46, 37, 0.06);
    }
    .hero-card { grid-column: span 7; background: linear-gradient(145deg, rgba(255, 249, 237, 0.96), rgba(246, 240, 228, 0.92)); }
    .compact-panel { grid-column: span 5; }
    .progress-panel { grid-column: span 5; }
    .logs-panel { grid-column: span 7; }
    .empty-state.error { border-color: rgba(217, 93, 57, 0.24); }
    .eyebrow { margin: 0 0 8px; font-size: 0.76rem; letter-spacing: 0.14em; text-transform: uppercase; color: #d06f1e; font-weight: 700; }
    h3, p, h4 { margin: 0; }
    h3 { font-size: 1.65rem; line-height: 1.08; letter-spacing: -0.04em; font-family: "Sora", "Avenir Next", sans-serif; }
    h4 { font-size: 1rem; color: #17382c; margin-bottom: 12px; }
    .hero-top, .panel-header, .progress-copy, .list-row { display: flex; justify-content: space-between; gap: 16px; align-items: center; }
    .lede { margin-top: 10px; color: #60736c; line-height: 1.6; }
    .cta-row { display: flex; gap: 10px; margin-top: 18px; flex-wrap: wrap; }
    .primary-button, .ghost-button, .chip, .pill {
      text-decoration: none;
      border-radius: 999px;
      font-weight: 700;
    }
    .primary-button, .ghost-button {
      padding: 11px 16px;
      cursor: pointer;
    }
    .primary-button { border: none; background: linear-gradient(135deg, #ef7f45, #d95d39); color: #fff9f4; }
    .ghost-button { border: 1px solid rgba(22, 61, 52, 0.12); background: rgba(255,255,255,0.76); color: #214d40; }
    .chip, .pill {
      padding: 8px 12px; font-size: 0.82rem;
      background: rgba(45, 122, 88, 0.1); color: #276d50;
    }
    .summary-strip {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
      margin-top: 18px;
    }
    .strip-item, .metric-card {
      padding: 14px 16px;
      border-radius: 18px;
      background: rgba(249, 251, 250, 0.88);
      border: 1px solid rgba(118, 139, 127, 0.12);
    }
    .strip-item span, .strip-item small, .metric-card span, .metric-card small, .list-row p, .empty-copy {
      display: block;
      color: #687b73;
    }
    .strip-item strong, .metric-card strong {
      display: block;
      margin: 8px 0 4px;
      font-size: 1.45rem;
      letter-spacing: -0.04em;
    }
    .metric-grid { display: grid; gap: 12px; margin-top: 18px; }
    .compact-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .stack { display: grid; gap: 16px; margin-top: 18px; }
    .progress-row { display: grid; gap: 10px; }
    .progress-track { height: 12px; border-radius: 999px; overflow: hidden; background: rgba(22, 61, 52, 0.08); }
    .progress-fill { height: 100%; border-radius: inherit; background: linear-gradient(90deg, #214d40, #4fa67f); }
    .list-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 18px; }
    .list-column { min-width: 0; }
    .list-row { padding: 14px 16px; border-radius: 18px; background: rgba(248, 250, 249, 0.9); border: 1px solid rgba(118, 139, 127, 0.12); align-items: flex-start; margin-bottom: 12px; }
    @media (max-width: 1100px) {
      .hero-card, .compact-panel, .progress-panel, .logs-panel { grid-column: span 12; }
    }
    @media (max-width: 720px) {
      .summary-strip, .compact-grid, .list-grid { grid-template-columns: 1fr; }
      .hero-top, .panel-header, .progress-copy, .list-row { flex-direction: column; align-items: flex-start; }
    }
  `
})
export class DashboardPageComponent {
  protected readonly session = inject(SessionService);
  private readonly api = inject(ApiService);

  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly summary = signal<ProfileSummary | null>(null);
  protected readonly nutrition = signal<NutritionPlan | null>(null);
  protected readonly plan = signal<WorkoutPlan | null>(null);
  protected readonly workoutLogs = signal<WorkoutLog[]>([]);
  protected readonly foodLogs = signal<FoodLog[]>([]);
  protected readonly checkins = signal<Checkin[]>([]);

  protected readonly todayKey = computed(() => getLocalDateKey());

  protected readonly totalExercises = computed(() =>
    this.plan()?.days.reduce((total, day) => total + day.exercises.length, 0) ?? 0
  );

  protected readonly completedExercises = computed(() =>
    this.plan()?.days.reduce(
      (total, day) => total + day.exercises.filter((exercise) => exercise.is_completed).length,
      0
    ) ?? 0
  );

  protected readonly adherencePercent = computed(() => {
    const total = this.totalExercises();
    return total ? Math.round((this.completedExercises() / total) * 100) : 0;
  });

  protected readonly todayFoodLogs = computed(() =>
    this.foodLogs().filter((item) => normalizeDateKey(item.date) === this.todayKey())
  );

  protected readonly todayWorkoutLogs = computed(() =>
    this.workoutLogs().filter((item) => normalizeDateKey(item.date) === this.todayKey())
  );

  protected readonly weeklyFoodLogs = computed(() =>
    this.foodLogs()
      .filter((item) => this.isWithinLastDays(item.date, 7))
  );

  protected readonly weeklyWorkoutLogs = computed(() =>
    this.workoutLogs()
      .filter((item) => this.isWithinLastDays(item.date, 7))
  );

  protected readonly recentWorkoutLogs = computed(() => this.workoutLogs().slice(0, 4));
  protected readonly recentFoodLogs = computed(() => this.foodLogs().slice(0, 4));

  protected readonly todayCalories = computed(() =>
    this.todayFoodLogs().reduce((sum, item) => sum + item.calories, 0)
  );

  protected readonly todayCaloriesBurned = computed(() =>
    Math.round(this.todayWorkoutLogs().reduce((sum, item) => sum + (item.calories_burned ?? 0), 0))
  );

  protected readonly todayNetCalories = computed(() =>
    Math.max(this.todayCalories() - this.todayCaloriesBurned(), 0)
  );

  protected readonly todayProtein = computed(() =>
    Math.round(this.todayFoodLogs().reduce((sum, item) => sum + (item.protein_g ?? 0), 0))
  );

  protected readonly todayWorkoutCount = computed(() => this.todayWorkoutLogs().length);
  protected readonly todaySets = computed(() =>
    this.todayWorkoutLogs().reduce((sum, item) => sum + item.sets_completed, 0)
  );

  protected readonly weeklyCalories = computed(() =>
    this.weeklyFoodLogs().reduce((sum, item) => sum + item.calories, 0)
  );

  protected readonly weeklyCaloriesBurned = computed(() =>
    Math.round(this.weeklyWorkoutLogs().reduce((sum, item) => sum + (item.calories_burned ?? 0), 0))
  );

  protected readonly weeklyNetCalories = computed(() =>
    Math.max(this.weeklyCalories() - this.weeklyCaloriesBurned(), 0)
  );

  protected readonly weeklyWorkoutCount = computed(() =>
    new Set(this.weeklyWorkoutLogs().map((item) => item.date)).size
  );

  protected readonly weeklyExercisesLogged = computed(() => this.weeklyWorkoutLogs().length);

  protected readonly weeklyCalorieTarget = computed(() =>
    this.nutrition()?.target_calories ? this.nutrition()!.target_calories * 7 : 0
  );

  protected readonly todayCaloriePercent = computed(() => {
    const target = this.nutrition()?.target_calories ?? 0;
    return target ? Math.min(Math.round((this.todayNetCalories() / target) * 100), 100) : 0;
  });

  protected readonly weeklyCaloriePercent = computed(() => {
    const target = this.weeklyCalorieTarget();
    return target ? Math.min(Math.round((this.weeklyNetCalories() / target) * 100), 100) : 0;
  });

  constructor() {
    effect(() => {
      const profileId = this.session.activeProfileId();
      const refreshVersion = this.session.dashboardRefreshVersion();
      void refreshVersion;

      if (!profileId) {
        this.summary.set(null);
        this.nutrition.set(null);
        this.plan.set(null);
        this.workoutLogs.set([]);
        this.foodLogs.set([]);
        this.checkins.set([]);
        this.error.set('');
        return;
      }

      void this.loadDashboard(profileId);
    });
  }

  protected caloriesDeltaToday(): string {
    const target = this.nutrition()?.target_calories ?? 0;
    if (!target) {
      return 'No target';
    }

    return this.formatDelta(this.todayNetCalories() - target, 'kcal');
  }

  protected weeklyCaloriesDelta(): string {
    const target = this.weeklyCalorieTarget();
    if (!target) {
      return 'No target';
    }

    return this.formatDelta(this.weeklyNetCalories() - target, 'kcal');
  }

  protected caloriesProgressText(): string {
    const target = this.nutrition()?.target_calories ?? 0;
    if (!target) {
      return 'No target available';
    }

    return this.todayNetCalories() >= target ? 'At or above target' : 'Below target';
  }

  protected proteinProgressText(): string {
    const target = this.nutrition()?.protein_g ?? 0;
    if (!target) {
      return 'No target available';
    }

    return this.todayProtein() >= target ? 'Target met' : `${target - this.todayProtein()} g remaining`;
  }

  protected formatLabel(value: string): string {
    return value.replace(/_/g, ' ');
  }

  protected formatDateLabel(dateText: string): string {
    return normalizeDateKey(dateText) === this.todayKey() ? 'Today' : formatDisplayDate(dateText);
  }

  private async loadDashboard(profileId: string): Promise<void> {
    this.loading.set(true);
    this.error.set('');

    try {
      const [summary, workouts, foodLogs, checkins] = await Promise.all([
        firstValueFrom(this.api.getProfileSummary(profileId)),
        firstValueFrom(this.api.getWorkoutLogs(profileId)),
        firstValueFrom(this.api.getFoodLogs(profileId)),
        firstValueFrom(this.api.getCheckins(profileId)),
      ]);
      this.summary.set(summary);
      this.workoutLogs.set(workouts);
      this.foodLogs.set(foodLogs);
      this.checkins.set(checkins);
      this.nutrition.set(await firstValueFrom(this.api.getNutritionPlan(summary.profile)));

      try {
        this.plan.set(await firstValueFrom(this.api.getLatestPlan(profileId)));
      } catch {
        this.plan.set(null);
      }
    } catch (error) {
      this.error.set(this.getErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  private isWithinLastDays(dateText: string, days: number): boolean {
    const itemDate = new Date(`${normalizeDateKey(dateText)}T00:00:00`);
    if (Number.isNaN(itemDate.getTime())) {
      return false;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(today);
    start.setDate(today.getDate() - (days - 1));
    return itemDate >= start && itemDate <= today;
  }

  private formatDelta(value: number, suffix: string): string {
    const rounded = Math.round(value);
    return `${rounded > 0 ? '+' : ''}${rounded} ${suffix}`;
  }

  private getErrorMessage(error: unknown): string {
    if (typeof error === 'object' && error && 'message' in error) {
      return String(error.message);
    }

    return 'Unexpected error while loading dashboard data.';
  }
}
