import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { ApiService } from '../core/api.service';
import { getLocalDateKey } from '../core/date.utils';
import { WorkoutPlan, WorkoutPlanExercise } from '../core/api.models';
import { SessionService } from '../core/session.service';

function estimateWorkoutCalories(sets: number, reps: number, difficulty: string): number {
  const difficultyMultiplier = difficulty === 'hard' ? 8 : difficulty === 'easy' ? 4.5 : 6;
  return Math.round(Math.max(sets * reps * difficultyMultiplier * 0.9, 40));
}

@Component({
  selector: 'app-plan-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (!session.hasActiveProfile()) {
      <section class="empty-state">
        <p class="eyebrow">Plan</p>
        <h3>Select a profile to load its active plan.</h3>
      </section>
    } @else if (loading()) {
      <section class="empty-state">
        <p class="eyebrow">Plan</p>
        <h3>Loading plan...</h3>
      </section>
    } @else if (error()) {
      <section class="empty-state error">
        <p class="eyebrow">Plan</p>
        <h3>Could not load the plan.</h3>
        <p>{{ error() }}</p>
      </section>
    } @else if (plan()) {
      <section class="plan-grid">
        <article class="panel wide">
          <div class="header-row">
            <div>
              <p class="eyebrow">Active Plan</p>
              <h3>{{ plan()!.split }}</h3>
            </div>
            <span class="chip">{{ adherencePercent() }}% complete</span>
          </div>

          <div class="day-grid">
            @for (day of plan()!.days; track day.id; let index = $index) {
              <button type="button" class="day-card" [class.active]="index === selectedDayIndex()" (click)="selectedDayIndex.set(index)">
                <div class="day-top">
                  <strong>{{ day.day_name }}</strong>
                  <span>{{ day.focus }}</span>
                </div>
                <p>{{ day.exercises.length }} exercises planned</p>
                <small>{{ completedForDay(day) }}/{{ day.exercises.length }} done</small>
              </button>
            }
          </div>
        </article>

        <article class="panel plan-main">
          <p class="eyebrow">Selected Day</p>
          <h3>{{ selectedDay()?.day_name }}: {{ selectedDay()?.focus }}</h3>
          <div class="exercise-list">
            @for (item of selectedDay()?.exercises ?? []; track item.id) {
              <button type="button" class="exercise-row" [class.selected]="item.id === selectedExerciseId()" (click)="selectExercise(item)">
                <div>
                  <strong>{{ item.exercise_name }}</strong>
                  <p>{{ item.notes || 'No extra notes' }}</p>
                </div>
                <div class="exercise-actions">
                  <span class="pill">{{ item.sets }} x {{ item.reps }}</span>
                  <span class="status-pill" [class.done]="item.is_completed">
                    {{ item.is_completed ? 'Completed' : 'Planned' }}
                  </span>
                </div>
              </button>
            }
          </div>
        </article>

        <article class="panel plan-side">
          @if (selectedExercise()) {
            <p class="eyebrow">Exercise Editor</p>
            <h3>{{ selectedExercise()!.exercise_name }}</h3>
            <p class="helper-text">Adjust actual sets, reps, weight, difficulty, and notes before saving progress.</p>

            <div class="editor-grid">
              <label>
                <span>Actual sets</span>
                <input type="number" [(ngModel)]="editor.actualSets" name="actualSets" min="1" max="20" />
              </label>
              <label>
                <span>Actual reps</span>
                <input type="number" [(ngModel)]="editor.actualReps" name="actualReps" min="1" max="100" />
              </label>
              <label>
                <span>Actual weight (kg)</span>
                <input type="number" [(ngModel)]="editor.actualWeightKg" name="actualWeightKg" min="0" max="500" />
              </label>
              <label>
                <span>Difficulty</span>
                <select [(ngModel)]="editor.actualDifficulty" name="actualDifficulty">
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </label>
              <label class="editor-wide">
                <span>Notes</span>
                <textarea rows="4" [(ngModel)]="editor.notes" name="exerciseNotes"></textarea>
              </label>
            </div>

            <div class="action-stack">
              <button type="button" class="primary-button" (click)="saveExerciseProgress(false)" [disabled]="updatingExerciseId() === selectedExercise()!.id">
                {{ updatingExerciseId() === selectedExercise()!.id ? 'Saving...' : 'Save Progress' }}
              </button>
              <button type="button" class="ghost-button" (click)="saveExerciseProgress(true)" [disabled]="selectedExercise()!.is_completed || updatingExerciseId() === selectedExercise()!.id">
                {{ selectedExercise()!.is_completed ? 'Completed' : 'Save + Log for Today' }}
              </button>
              <button type="button" class="ghost-button" (click)="loadPlan()">Reload Latest Plan</button>
              <button type="button" class="ghost-button" (click)="generateNextWeek()" [disabled]="generating()">
                {{ generating() ? 'Generating...' : 'Generate Next Week' }}
              </button>
            </div>
          } @else {
            <p class="eyebrow">Exercise Editor</p>
            <h3>Select an exercise</h3>
            <p class="helper-text">Choose any exercise from the selected day to edit its actual values and save progress.</p>
          }

          @if (message()) {
            <p class="feedback">{{ message() }}</p>
          }
        </article>
      </section>
    } @else {
      <section class="empty-state">
        <p class="eyebrow">Plan</p>
        <h3>No plan found yet.</h3>
        <p>Use the Coach or Plan page to generate one for the active profile.</p>
      </section>
    }
  `,
  styles: `
    :host { display: block; }
    .plan-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 24px; }
    .panel, .empty-state {
      grid-column: span 4; background: rgba(255,255,255,0.76); border: 1px solid rgba(118,139,127,0.16);
      border-radius: 28px; padding: 26px; box-shadow: 0 20px 45px rgba(24, 46, 37, 0.06);
    }
    .wide { grid-column: span 12; }
    .plan-main { grid-column: span 8; }
    .plan-side { grid-column: span 4; }
    .empty-state.error { border-color: rgba(217, 93, 57, 0.24); }
    .eyebrow { margin: 0 0 8px; font-size: 0.76rem; letter-spacing: 0.14em; text-transform: uppercase; color: #d06f1e; font-weight: 700; }
    h3, p { margin: 0; }
    h3 { font-size: 1.8rem; line-height: 1.08; letter-spacing: -0.04em; font-family: "Sora", "Avenir Next", sans-serif; }
    .helper-text { margin-top: 10px; color: #60736c; line-height: 1.6; }
    .header-row, .day-top, .exercise-row, .exercise-actions { display: flex; justify-content: space-between; gap: 16px; }
    .header-row { align-items: center; }
    .chip, .pill, .status-pill {
      border-radius: 999px; padding: 8px 12px; font-size: 0.82rem; font-weight: 700;
      background: rgba(45,122,88,0.1); color: #276d50;
    }
    .status-pill.done { background: rgba(39,109,80,0.14); }
    .day-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-top: 22px; }
    .day-card {
      padding: 16px; border-radius: 20px; background: rgba(248,250,249,0.9); border: 1px solid rgba(118,139,127,0.12);
      text-align: left; cursor: pointer;
    }
    .day-card.active { background: linear-gradient(145deg, #173d33, #245344); color: #eff8f3; }
    .day-top { align-items: center; }
    .day-top span, .day-card p, .day-card small, .exercise-row p { color: inherit; opacity: 0.8; }
    .day-card p { margin-top: 10px; line-height: 1.55; }
    .day-card small { display: block; margin-top: 12px; }
    .exercise-list, .action-stack { display: grid; gap: 14px; margin-top: 22px; }
    .exercise-row { align-items: flex-start; width: 100%; text-align: left; padding: 16px; border-radius: 20px; background: rgba(248,250,249,0.9); border: 1px solid rgba(118,139,127,0.12); cursor: pointer; }
    .exercise-row.selected { border-color: rgba(39,109,80,0.34); background: rgba(241,248,244,0.95); }
    .exercise-actions { align-items: center; }
    .exercise-row strong { display: block; margin-bottom: 6px; }
    .exercise-row p { line-height: 1.6; color: #60736c; }
    .editor-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-top: 18px; }
    .editor-grid label { display: grid; gap: 8px; }
    .editor-grid span { color: #355247; font-weight: 600; }
    .editor-grid input, .editor-grid select, .editor-grid textarea {
      width: 100%; border-radius: 16px; border: 1px solid rgba(118,139,127,0.18); padding: 12px 14px;
      background: rgba(251,252,250,0.92); color: #163428;
    }
    .editor-wide { grid-column: span 2; }
    .primary-button, .ghost-button {
      border-radius: 18px; padding: 14px 16px; font: inherit; font-weight: 700; cursor: pointer;
    }
    .primary-button { border: none; background: linear-gradient(135deg, #ef7f45, #d95d39); color: #fff9f4; }
    .ghost-button { border: 1px solid rgba(22, 61, 52, 0.12); background: rgba(255,255,255,0.76); color: #214d40; }
    .feedback { color: #276d50; font-weight: 600; }
    @media (max-width: 1080px) { .panel, .wide, .plan-main, .plan-side { grid-column: span 12; } }
    @media (max-width: 760px) { .day-grid, .editor-grid { grid-template-columns: 1fr; } .editor-wide { grid-column: auto; } .header-row, .exercise-row, .day-top, .exercise-actions { flex-direction: column; align-items: flex-start; } }
  `
})
export class PlanPageComponent {
  protected readonly session = inject(SessionService);
  private readonly api = inject(ApiService);

  protected readonly loading = signal(false);
  protected readonly generating = signal(false);
  protected readonly updatingExerciseId = signal('');
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly plan = signal<WorkoutPlan | null>(null);
  protected readonly selectedDayIndex = signal(0);
  protected readonly selectedExerciseId = signal('');

  protected editor = {
    actualSets: 3,
    actualReps: 10,
    actualWeightKg: 0,
    actualDifficulty: 'medium',
    notes: '',
  };

  protected readonly selectedDay = computed(
    () => this.plan()?.days[this.selectedDayIndex()] ?? null
  );

  protected readonly selectedExercise = computed(
    () => this.selectedDay()?.exercises.find((exercise) => exercise.id === this.selectedExerciseId()) ?? null
  );

  protected readonly adherencePercent = computed(() => {
    const plan = this.plan();
    if (!plan) {
      return 0;
    }

    const total = plan.days.reduce((sum, day) => sum + day.exercises.length, 0);
    const completed = plan.days.reduce(
      (sum, day) => sum + day.exercises.filter((exercise) => exercise.is_completed).length,
      0
    );

    return total ? Math.round((completed / total) * 100) : 0;
  });

  constructor() {
    effect(() => {
      const profileId = this.session.activeProfileId();
      if (!profileId) {
        this.plan.set(null);
        this.error.set('');
        return;
      }

      void this.loadPlan();
    });
  }

  protected async loadPlan(): Promise<void> {
    await this.loadPlanInternal(false);
  }

  private async loadPlanInternal(resetSelection: boolean): Promise<void> {
    const profileId = this.session.activeProfileId();
    if (!profileId) {
      return;
    }

    this.loading.set(true);
    this.error.set('');

    try {
      const nextPlan = await firstValueFrom(this.api.getLatestPlan(profileId));
      this.plan.set(nextPlan);
      const nextIndex = resetSelection
        ? 0
        : Math.min(this.selectedDayIndex(), Math.max(nextPlan.days.length - 1, 0));
      this.selectedDayIndex.set(nextIndex);
      const currentDay = nextPlan.days[nextIndex];
      if (!currentDay) {
        this.selectedExerciseId.set('');
        return;
      }
      const nextExerciseId = currentDay.exercises.some((exercise) => exercise.id === this.selectedExerciseId())
        ? this.selectedExerciseId()
        : (currentDay.exercises[0]?.id ?? '');
      this.selectedExerciseId.set(nextExerciseId);
      const exercise = currentDay.exercises.find((item) => item.id === nextExerciseId);
      if (exercise) {
        this.patchEditor(exercise);
      }
    } catch (error) {
      this.plan.set(null);
      this.error.set(this.getErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected async generateNextWeek(): Promise<void> {
    const profileId = this.session.activeProfileId();
    if (!profileId) {
      return;
    }

    this.generating.set(true);
    this.error.set('');
    this.message.set('');

    try {
      const result = await firstValueFrom(
        this.api.sendChat(
          "Generate and save my next week's workout plan using my profile, recent adherence, and recovery context. Include strength and cardio/conditioning where appropriate.",
          profileId,
          {}
        )
      );
      this.message.set(result.answer);
      await this.loadPlan();
    } catch (error) {
      this.error.set(this.getErrorMessage(error));
    } finally {
      this.generating.set(false);
    }
  }

  protected async markCompleted(exercise: WorkoutPlanExercise): Promise<void> {
    const profileId = this.session.activeProfileId();
    if (!profileId) {
      return;
    }

    const repsNumber = Number.parseInt(exercise.reps, 10);
    this.updatingExerciseId.set(exercise.id);
    this.error.set('');
    this.message.set('');

    try {
      await firstValueFrom(
        this.api.updatePlanExercise(exercise.id, {
          is_completed: true,
          actual_sets: exercise.actual_sets ?? exercise.sets,
          actual_reps: exercise.actual_reps ?? (Number.isNaN(repsNumber) ? undefined : repsNumber),
          actual_weight_kg: exercise.actual_weight_kg ?? 0,
          actual_difficulty: exercise.actual_difficulty ?? 'medium',
          notes: exercise.notes ?? '',
        })
      );

      await firstValueFrom(
        this.api.saveWorkoutLog({
          user_id: profileId,
          date: getLocalDateKey(),
          exercise_name: exercise.exercise_name,
          sets_completed: exercise.actual_sets ?? exercise.sets,
          reps_completed: exercise.actual_reps ?? (Number.isNaN(repsNumber) ? 10 : repsNumber),
          weight_kg: exercise.actual_weight_kg ?? 0,
          calories_burned: estimateWorkoutCalories(
            exercise.actual_sets ?? exercise.sets,
            exercise.actual_reps ?? (Number.isNaN(repsNumber) ? 10 : repsNumber),
            exercise.actual_difficulty ?? 'medium'
          ),
          difficulty: exercise.actual_difficulty ?? 'medium',
          notes: exercise.notes ?? '',
        })
      );

      this.session.triggerDashboardRefresh();
      this.message.set(`${exercise.exercise_name} marked complete and logged for today.`);
      await this.loadPlanInternal(false);
    } catch (error) {
      this.error.set(this.getErrorMessage(error));
    } finally {
      this.updatingExerciseId.set('');
    }
  }

  protected selectExercise(exercise: WorkoutPlanExercise): void {
    this.selectedExerciseId.set(exercise.id);
    this.patchEditor(exercise);
    this.message.set('');
    this.error.set('');
  }

  protected async saveExerciseProgress(andLogWorkout: boolean): Promise<void> {
    const profileId = this.session.activeProfileId();
    const exercise = this.selectedExercise();
    if (!profileId || !exercise) {
      return;
    }

    this.updatingExerciseId.set(exercise.id);
    this.error.set('');
    this.message.set('');

    try {
      await firstValueFrom(
        this.api.updatePlanExercise(exercise.id, {
          is_completed: andLogWorkout || exercise.is_completed,
          actual_sets: this.editor.actualSets,
          actual_reps: this.editor.actualReps,
          actual_weight_kg: this.editor.actualWeightKg,
          actual_difficulty: this.editor.actualDifficulty,
          notes: this.editor.notes,
        })
      );

      if (andLogWorkout) {
        await firstValueFrom(
          this.api.saveWorkoutLog({
            user_id: profileId,
            date: getLocalDateKey(),
            exercise_name: exercise.exercise_name,
            sets_completed: this.editor.actualSets,
            reps_completed: this.editor.actualReps,
            weight_kg: this.editor.actualWeightKg,
            calories_burned: estimateWorkoutCalories(
              this.editor.actualSets,
              this.editor.actualReps,
              this.editor.actualDifficulty
            ),
            difficulty: this.editor.actualDifficulty,
            notes: this.editor.notes,
          })
        );
        this.message.set(`${exercise.exercise_name} updated and logged for today.`);
      } else {
        this.message.set(`${exercise.exercise_name} progress updated.`);
      }

      this.session.triggerDashboardRefresh();
      await this.loadPlanInternal(false);
    } catch (error) {
      this.error.set(this.getErrorMessage(error));
    } finally {
      this.updatingExerciseId.set('');
    }
  }

  protected completedForDay(day: WorkoutPlan['days'][number]): number {
    return day.exercises.filter((exercise) => exercise.is_completed).length;
  }

  private patchEditor(exercise: WorkoutPlanExercise): void {
    this.editor = {
      actualSets: exercise.actual_sets ?? exercise.sets,
      actualReps: exercise.actual_reps ?? this.parseRepValue(exercise.reps),
      actualWeightKg: exercise.actual_weight_kg ?? 0,
      actualDifficulty: exercise.actual_difficulty ?? 'medium',
      notes: exercise.notes ?? '',
    };
  }

  private parseRepValue(reps: string): number {
    const parsed = Number.parseInt(reps, 10);
    return Number.isNaN(parsed) ? 10 : parsed;
  }

  private getErrorMessage(error: unknown): string {
    if (typeof error === 'object' && error && 'message' in error) {
      return String(error.message);
    }

    return 'Unexpected error while loading the plan.';
  }
}
