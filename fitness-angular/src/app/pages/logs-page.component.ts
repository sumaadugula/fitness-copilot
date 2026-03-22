import { CommonModule } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { ApiService } from '../core/api.service';
import { Checkin, WorkoutLog } from '../core/api.models';
import { formatDisplayDate, getLocalDateKey, normalizeDateKey } from '../core/date.utils';
import { SessionService } from '../core/session.service';

@Component({
  selector: 'app-logs-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (!session.hasActiveProfile()) {
      <section class="empty-state">
        <p class="eyebrow">Logs</p>
        <h3>Select a profile to save workout and check-in data.</h3>
      </section>
    } @else {
      <section class="logs-grid">
        <article class="panel">
          <p class="eyebrow">Workout Log</p>
          <h3>Save a completed workout</h3>

          <form class="form-grid" (ngSubmit)="saveWorkout()">
            <label>
              <span>Date</span>
              <input type="date" [(ngModel)]="workout.date" name="workoutDate" />
            </label>
            <label>
              <span>Exercise name</span>
              <input type="text" [(ngModel)]="workout.exercise_name" name="exerciseName" placeholder="Enter exercise name" />
            </label>
            <label>
              <span>Sets completed</span>
              <input type="number" [(ngModel)]="workout.sets_completed" name="setsCompleted" placeholder="e.g. 3" />
            </label>
            <label>
              <span>Reps completed</span>
              <input type="number" [(ngModel)]="workout.reps_completed" name="repsCompleted" placeholder="e.g. 10" />
            </label>
            <label>
              <span>Weight (kg)</span>
              <input type="number" [(ngModel)]="workout.weight_kg" name="weightUsed" placeholder="e.g. 12.5" />
            </label>
            <label>
              <span>Calories burned</span>
              <input type="number" [(ngModel)]="workout.calories_burned" name="caloriesBurned" placeholder="e.g. 180" />
              @if (estimatedWorkoutCaloriesPreview() > 0 && workout.calories_burned === null) {
                <small class="field-hint">Leave this blank to auto-calculate about {{ estimatedWorkoutCaloriesPreview() }} kcal.</small>
              }
            </label>
            <label>
              <span>Difficulty</span>
              <select [(ngModel)]="workout.difficulty" name="difficulty">
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </label>
            <label class="wide">
              <span>Notes</span>
              <textarea rows="4" [(ngModel)]="workout.notes" name="workoutNotes" placeholder="Optional workout notes"></textarea>
            </label>
            <button type="submit" class="primary-button wide" [disabled]="savingWorkout()">
              {{ savingWorkout() ? 'Saving...' : 'Save Workout Log' }}
            </button>
          </form>

          @if (workoutMessage()) {
            <p class="feedback">{{ workoutMessage() }}</p>
          }
          @if (workoutError()) {
            <p class="feedback error">{{ workoutError() }}</p>
          }
        </article>

        <article class="panel">
          <p class="eyebrow">Weekly Check-in</p>
          <h3>Save recovery and body metrics</h3>

          <form class="form-grid" (ngSubmit)="saveCheckin()">
            <label>
              <span>Date</span>
              <input type="date" [(ngModel)]="checkin.date" name="checkinDate" />
            </label>
            <label>
              <span>Weight (kg)</span>
              <input type="number" [(ngModel)]="checkin.weight_kg" name="checkinWeight" placeholder="e.g. 70" />
            </label>
            <label>
              <span>Waist (cm)</span>
              <input type="number" [(ngModel)]="checkin.waist_cm" name="waistCm" placeholder="Optional" />
            </label>
            <label>
              <span>Energy score</span>
              <input type="number" [(ngModel)]="checkin.energy_score" name="energyScore" min="1" max="10" placeholder="1-10" />
            </label>
            <label>
              <span>Sleep score</span>
              <input type="number" [(ngModel)]="checkin.sleep_score" name="sleepScore" min="1" max="10" placeholder="1-10" />
            </label>
            <label>
              <span>Adherence score</span>
              <input type="number" [(ngModel)]="checkin.adherence_score" name="adherenceScore" min="1" max="10" placeholder="1-10" />
            </label>
            <label class="wide">
              <span>Notes</span>
              <textarea rows="4" [(ngModel)]="checkin.notes" name="checkinNotes" placeholder="Optional recovery notes"></textarea>
            </label>
            <button type="submit" class="primary-button wide" [disabled]="savingCheckin()">
              {{ savingCheckin() ? 'Saving...' : 'Save Check-in' }}
            </button>
          </form>

          @if (checkinMessage()) {
            <p class="feedback">{{ checkinMessage() }}</p>
          }
          @if (checkinError()) {
            <p class="feedback error">{{ checkinError() }}</p>
          }
        </article>

        <article class="panel history">
          <p class="eyebrow">Recent Workouts</p>
          <h3>Latest logged sessions</h3>
          <div class="history-list">
            @for (item of workoutHistory(); track item.id) {
              <div class="history-row">
                <div>
                  <strong>{{ item.exercise_name }}</strong>
                  <p>{{ formatDate(item.date) }} · {{ item.sets_completed }} x {{ item.reps_completed }} · {{ item.difficulty }}</p>
                </div>
                <span class="pill">{{ item.weight_kg }} kg · {{ item.calories_burned ?? 0 }} kcal</span>
              </div>
            } @empty {
              <p class="empty-copy">No workout history yet.</p>
            }
          </div>
        </article>

        <article class="panel history">
          <p class="eyebrow">Recent Check-ins</p>
          <h3>Latest recovery entries</h3>
          <div class="history-list">
            @for (item of checkinHistory(); track item.id) {
              <div class="history-row">
                <div>
                  <strong>{{ formatDate(item.date) }}</strong>
                  <p>Energy {{ item.energy_score }}/10 · Sleep {{ item.sleep_score }}/10 · Adherence {{ item.adherence_score }}/10</p>
                </div>
                <span class="pill">{{ item.weight_kg }} kg</span>
              </div>
            } @empty {
              <p class="empty-copy">No check-in history yet.</p>
            }
          </div>
        </article>
      </section>
    }

  `,
  styles: `
    :host { display: block; }
    .logs-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }
    .panel, .empty-state {
      background: rgba(255,255,255,0.76); border: 1px solid rgba(118,139,127,0.16);
      border-radius: 28px; padding: 26px; box-shadow: 0 20px 45px rgba(24, 46, 37, 0.06);
    }
    .eyebrow { margin: 0 0 8px; font-size: 0.76rem; letter-spacing: 0.14em; text-transform: uppercase; color: #d06f1e; font-weight: 700; }
    h3, p { margin: 0; }
    h3 { font-size: 1.8rem; line-height: 1.08; letter-spacing: -0.04em; font-family: "Sora", "Avenir Next", sans-serif; }
    .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 22px; }
    label { display: grid; gap: 8px; }
    .wide { grid-column: span 2; }
    label span { color: #355247; font-weight: 600; }
    input, textarea, select {
      width: 100%; border-radius: 16px; border: 1px solid rgba(118,139,127,0.18); padding: 14px 15px;
      background: rgba(251,252,250,0.92); color: #163428;
    }
    textarea { resize: vertical; }
    .primary-button {
      border: none; border-radius: 18px; padding: 14px 16px; font: inherit; font-weight: 700; cursor: pointer;
      background: linear-gradient(135deg, #ef7f45, #d95d39); color: #fff9f4;
    }
    .history-list { display: grid; gap: 12px; margin-top: 20px; }
    .history-row {
      display: flex; justify-content: space-between; gap: 16px; align-items: center;
      padding: 14px 16px; border-radius: 18px; background: rgba(248,250,249,0.9); border: 1px solid rgba(118,139,127,0.12);
    }
    .history-row strong { display: block; margin-bottom: 6px; }
    .history-row p, .empty-copy { color: #60736c; line-height: 1.6; }
    .pill {
      border-radius: 999px; padding: 8px 12px; font-size: 0.82rem; font-weight: 700;
      background: rgba(45,122,88,0.1); color: #276d50;
    }
    .field-hint { color: #60736c; font-size: 0.88rem; }
    .feedback { margin-top: 14px; color: #276d50; font-weight: 600; }
    .feedback.error { color: #b64c2c; }
    @media (max-width: 960px) { .logs-grid { grid-template-columns: 1fr; } }
    @media (max-width: 640px) { .form-grid { grid-template-columns: 1fr; } .wide { grid-column: auto; } .history-row { flex-direction: column; align-items: flex-start; } }
  `
})
export class LogsPageComponent {
  protected readonly session = inject(SessionService);
  private readonly api = inject(ApiService);

  protected readonly loadingHistory = signal(false);
  protected readonly savingWorkout = signal(false);
  protected readonly savingCheckin = signal(false);
  protected readonly workoutMessage = signal('');
  protected readonly checkinMessage = signal('');
  protected readonly workoutError = signal('');
  protected readonly checkinError = signal('');
  protected readonly workoutHistory = signal<WorkoutLog[]>([]);
  protected readonly checkinHistory = signal<Checkin[]>([]);

  protected workout = {
    date: getLocalDateKey(),
    exercise_name: '',
    sets_completed: null as number | null,
    reps_completed: null as number | null,
    weight_kg: null as number | null,
    calories_burned: null as number | null,
    difficulty: 'medium',
    notes: '',
  };

  protected checkin = {
    date: getLocalDateKey(),
    weight_kg: null as number | null,
    waist_cm: null as number | null,
    energy_score: null as number | null,
    sleep_score: null as number | null,
    adherence_score: null as number | null,
    notes: '',
  };

  constructor() {
    effect(() => {
      const profileId = this.session.activeProfileId();
      if (!profileId) {
        this.workoutHistory.set([]);
        this.checkinHistory.set([]);
        return;
      }

      void this.loadHistory(profileId);
    });
  }

  protected async saveWorkout(): Promise<void> {
    const profileId = this.session.activeProfileId();
    if (!profileId) {
      return;
    }

    if (
      !this.workout.exercise_name.trim() ||
      this.workout.sets_completed === null ||
      this.workout.reps_completed === null ||
      this.workout.weight_kg === null
    ) {
      this.workoutError.set('Please complete the required workout fields before saving.');
      return;
    }

    this.savingWorkout.set(true);
    this.workoutError.set('');
    this.checkinError.set('');
    this.workoutMessage.set('');

    try {
      const estimatedCalories =
        this.workout.calories_burned ??
        this.estimateWorkoutCalories(
          this.workout.sets_completed,
          this.workout.reps_completed,
          this.workout.difficulty
        );
      const payload = {
        user_id: profileId,
        date: normalizeDateKey(this.workout.date),
        exercise_name: this.workout.exercise_name.trim(),
        sets_completed: this.workout.sets_completed,
        reps_completed: this.workout.reps_completed,
        weight_kg: this.workout.weight_kg,
        calories_burned: estimatedCalories,
        difficulty: this.workout.difficulty,
        notes: this.workout.notes,
      };
      const savedWorkout = await firstValueFrom(this.api.saveWorkoutLog(payload));
      this.prependWorkoutHistory(savedWorkout);
      this.session.triggerDashboardRefresh();
      this.workoutMessage.set(
        `Workout log saved. ${Math.round(savedWorkout.calories_burned ?? estimatedCalories)} kcal will be reflected on the dashboard.`
      );
      this.resetWorkoutForm();
    } catch (error) {
      this.workoutError.set(this.getErrorMessage(error));
    } finally {
      this.savingWorkout.set(false);
    }
  }

  protected async saveCheckin(): Promise<void> {
    const profileId = this.session.activeProfileId();
    if (!profileId) {
      return;
    }

    if (
      this.checkin.weight_kg === null ||
      this.checkin.energy_score === null ||
      this.checkin.sleep_score === null ||
      this.checkin.adherence_score === null
    ) {
      this.checkinError.set('Please complete the required check-in fields before saving.');
      return;
    }

    this.savingCheckin.set(true);
    this.checkinError.set('');
    this.workoutError.set('');
    this.checkinMessage.set('');

    try {
      const payload = {
        user_id: profileId,
        date: normalizeDateKey(this.checkin.date),
        weight_kg: this.checkin.weight_kg,
        waist_cm: this.checkin.waist_cm,
        energy_score: this.checkin.energy_score,
        sleep_score: this.checkin.sleep_score,
        adherence_score: this.checkin.adherence_score,
        notes: this.checkin.notes,
      };
      await firstValueFrom(
        this.api.saveCheckin(payload)
      );
      this.session.triggerDashboardRefresh();
      this.checkinMessage.set('Check-in saved.');
      await this.loadHistory(profileId);
    } catch (error) {
      this.checkinError.set(this.getErrorMessage(error));
    } finally {
      this.savingCheckin.set(false);
    }
  }

  private getErrorMessage(error: unknown): string {
    if (typeof error === 'object' && error && 'message' in error) {
      return String(error.message);
    }

    return 'Unexpected error while saving logs.';
  }

  protected formatDate(dateText: string): string {
    return formatDisplayDate(dateText);
  }

  protected estimatedWorkoutCaloriesPreview(): number {
    if (this.workout.sets_completed === null || this.workout.reps_completed === null) {
      return 0;
    }

    return this.estimateWorkoutCalories(
      this.workout.sets_completed,
      this.workout.reps_completed,
      this.workout.difficulty
    );
  }

  private estimateWorkoutCalories(sets: number, reps: number, difficulty: string): number {
    const difficultyMultiplier = difficulty === 'hard' ? 8 : difficulty === 'easy' ? 4.5 : 6;
    return Math.round(Math.max(sets * reps * difficultyMultiplier * 0.9, 40));
  }

  private resetWorkoutForm(): void {
    this.workout = {
      date: getLocalDateKey(),
      exercise_name: '',
      sets_completed: null,
      reps_completed: null,
      weight_kg: null,
      calories_burned: null,
      difficulty: 'medium',
      notes: '',
    };
  }

  private prependWorkoutHistory(item: WorkoutLog): void {
    const nextItems = [item, ...this.workoutHistory()]
      .sort((left, right) => normalizeDateKey(right.date).localeCompare(normalizeDateKey(left.date)))
      .slice(0, 6);
    this.workoutHistory.set(nextItems);
  }

  private async loadHistory(profileId: string): Promise<void> {
    this.loadingHistory.set(true);

    try {
      const [workouts, checkins] = await Promise.all([
        firstValueFrom(this.api.getWorkoutLogs(profileId)),
        firstValueFrom(this.api.getCheckins(profileId)),
      ]);
      this.workoutHistory.set(workouts.slice(0, 6));
      this.checkinHistory.set(checkins.slice(0, 6));
    } catch {
      this.workoutHistory.set([]);
      this.checkinHistory.set([]);
    } finally {
      this.loadingHistory.set(false);
    }
  }
}
