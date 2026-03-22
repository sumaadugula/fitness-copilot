import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { ApiService } from '../core/api.service';
import { UserProfile, UserProfileCreate } from '../core/api.models';
import { SessionService } from '../core/session.service';

type ProfileFormState = {
  name: string;
  age: number | null;
  gender: string;
  height_cm: number | null;
  weight_kg: number | null;
  goal: UserProfileCreate['goal'];
  activity_level: UserProfileCreate['activity_level'];
  diet_type: UserProfileCreate['diet_type'];
  training_days_per_week: number | null;
};

@Component({
  selector: 'app-profile-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="profile-grid">
      <article class="panel">
        <p class="eyebrow">Profile Setup</p>
        <h3>Create or load a working profile.</h3>
        <p class="intro">
          This page now talks to the real backend. Create a profile, then make it active for the rest of the app.
        </p>

        <form class="form-grid" (ngSubmit)="createProfile()" autocomplete="off">
          <label>
            <span>Name</span>
            <input type="text" [(ngModel)]="form.name" name="profile_name" placeholder="Enter your name" autocomplete="off" />
          </label>
          <label>
            <span>Age</span>
            <input type="number" [(ngModel)]="form.age" name="profile_age" placeholder="e.g. 30" min="15" max="80" autocomplete="off" />
          </label>
          <label>
            <span>Gender</span>
            <select [(ngModel)]="form.gender" name="profile_gender" autocomplete="off">
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </label>
          <label>
            <span>Goal</span>
            <select [(ngModel)]="form.goal" name="profile_goal" autocomplete="off">
              <option value="lose_fat">Lose fat</option>
              <option value="gain_muscle">Gain muscle</option>
              <option value="maintain">Maintain</option>
            </select>
          </label>
          <label>
            <span>Activity level</span>
            <select [(ngModel)]="form.activity_level" name="profile_activity_level" autocomplete="off">
              <option value="low">Low</option>
              <option value="moderate">Moderate</option>
              <option value="high">High</option>
            </select>
          </label>
          <label>
            <span>Diet type</span>
            <select [(ngModel)]="form.diet_type" name="profile_diet_type" autocomplete="off">
              <option value="veg">Veg</option>
              <option value="non_veg">Non veg</option>
              <option value="vegan">Vegan</option>
            </select>
          </label>
          <label>
            <span>Height (cm)</span>
            <input type="number" [(ngModel)]="form.height_cm" name="profile_height_cm" placeholder="e.g. 170" min="100" max="250" autocomplete="off" />
          </label>
          <label>
            <span>Weight (kg)</span>
            <input type="number" [(ngModel)]="form.weight_kg" name="profile_weight_kg" placeholder="e.g. 70" min="30" max="300" autocomplete="off" />
          </label>
          <label>
            <span>Training days / week</span>
            <input type="number" [(ngModel)]="form.training_days_per_week" name="profile_training_days_per_week" placeholder="e.g. 4" min="2" max="6" autocomplete="off" />
          </label>
          <label class="wide">
            <span>Equipment available</span>
            <input type="text" [(ngModel)]="equipmentText" name="profile_equipment" placeholder="e.g. dumbbells, bench, bands" autocomplete="off" />
          </label>
          <label class="wide">
            <span>Limitations or notes</span>
            <textarea rows="4" [(ngModel)]="limitationsText" name="profile_limitations" placeholder="Add injuries, schedule notes, or preferences" autocomplete="off"></textarea>
          </label>

          <div class="actions wide">
            <button type="submit" class="primary-button" [disabled]="saving()">
              {{ saving() ? 'Saving...' : 'Save Profile' }}
            </button>
            <button type="button" class="ghost-button" (click)="loadProfiles()">Refresh Profiles</button>
          </div>
        </form>

        @if (message()) {
          <p class="feedback">{{ message() }}</p>
        }
        @if (error()) {
          <p class="feedback error">{{ error() }}</p>
        }
      </article>

      <article class="panel summary">
        <p class="eyebrow">Saved Profiles</p>
        <h3>Choose the active profile</h3>
        <div class="summary-list">
          @for (item of profiles(); track item.id) {
            <div class="summary-row">
              <button type="button" class="summary-main" (click)="setActiveProfile(item.id)">
                <div>
                  <strong>{{ item.name }}</strong>
                  <span>{{ item.goal }} · {{ item.training_days_per_week }} days/week</span>
                </div>
                <small>{{ item.id === session.activeProfileId() ? 'Active' : 'Use profile' }}</small>
              </button>
              <button
                type="button"
                class="delete-button"
                (click)="deleteProfile(item)"
                [disabled]="deletingProfileId() === item.id"
              >
                {{ deletingProfileId() === item.id ? 'Deleting...' : 'Delete' }}
              </button>
            </div>
          } @empty {
            <p class="empty-copy">No saved profiles yet.</p>
          }
        </div>
      </article>
    </section>
  `,
  styles: `
    :host { display: block; }
    .profile-grid { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(280px, 0.8fr); gap: 24px; }
    .panel {
      background: rgba(255,255,255,0.76);
      border: 1px solid rgba(118,139,127,0.16);
      border-radius: 28px;
      padding: 26px;
      box-shadow: 0 20px 45px rgba(24, 46, 37, 0.06);
    }
    .eyebrow { margin: 0 0 8px; font-size: 0.76rem; letter-spacing: 0.14em; text-transform: uppercase; color: #d06f1e; font-weight: 700; }
    h3, p { margin: 0; }
    h3 { font-size: 1.8rem; line-height: 1.08; letter-spacing: -0.04em; font-family: "Sora", "Avenir Next", sans-serif; }
    .intro { margin-top: 12px; color: #60736c; line-height: 1.7; max-width: 58ch; }
    .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 24px; }
    label { display: grid; gap: 8px; }
    .wide { grid-column: span 2; }
    label span { color: #355247; font-weight: 600; }
    input, select, textarea {
      width: 100%; border-radius: 16px; border: 1px solid rgba(118,139,127,0.18);
      padding: 14px 15px; background: rgba(251,252,250,0.92); color: #163428;
    }
    textarea { resize: vertical; }
    .actions { display: flex; gap: 12px; flex-wrap: wrap; }
    .primary-button, .ghost-button {
      border-radius: 999px; padding: 12px 18px; font: inherit; font-weight: 700; cursor: pointer;
    }
    .primary-button { border: none; background: linear-gradient(135deg, #ef7f45, #d95d39); color: #fff9f4; }
    .ghost-button { border: 1px solid rgba(22, 61, 52, 0.12); background: rgba(255,255,255,0.76); color: #214d40; }
    .feedback { margin-top: 16px; color: #276d50; font-weight: 600; }
    .feedback.error { color: #b64c2c; }
    .summary-list { display: grid; gap: 14px; margin-top: 22px; }
    .summary-row {
      display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; align-items: center;
      padding: 14px 16px; border-radius: 18px; background: rgba(248,250,249,0.9); border: 1px solid rgba(118,139,127,0.12);
    }
    .summary-main {
      display: flex; justify-content: space-between; gap: 16px; align-items: center; width: 100%; text-align: left;
      border: none; background: transparent; padding: 0; cursor: pointer; font: inherit; color: inherit;
    }
    .summary-main strong, .summary-main span, .summary-main small { display: block; }
    .summary-main span { margin-top: 6px; color: #60736c; }
    .summary-main small { color: #276d50; font-weight: 700; }
    .delete-button {
      border-radius: 999px; padding: 10px 14px; border: 1px solid rgba(182, 76, 44, 0.18);
      background: rgba(255, 244, 240, 0.96); color: #b64c2c; font: inherit; font-weight: 700; cursor: pointer;
    }
    .delete-button:disabled { opacity: 0.65; cursor: progress; }
    .empty-copy { color: #60736c; }
    @media (max-width: 960px) { .profile-grid { grid-template-columns: 1fr; } }
    @media (max-width: 640px) {
      .form-grid { grid-template-columns: 1fr; }
      .wide { grid-column: auto; }
      .summary-row { grid-template-columns: 1fr; }
      .summary-main { flex-direction: column; align-items: flex-start; }
    }
  `
})
export class ProfilePageComponent implements OnInit {
  protected readonly session = inject(SessionService);
  private readonly api = inject(ApiService);

  protected readonly profiles = signal<UserProfile[]>([]);
  protected readonly saving = signal(false);
  protected readonly deletingProfileId = signal('');
  protected readonly error = signal('');
  protected readonly message = signal('');

  protected form: ProfileFormState = {
    name: '',
    age: null,
    gender: 'female',
    height_cm: null,
    weight_kg: null,
    goal: 'lose_fat',
    activity_level: 'moderate',
    diet_type: 'veg',
    training_days_per_week: null,
  };

  protected equipmentText = '';
  protected limitationsText = '';

  async ngOnInit(): Promise<void> {
    await this.loadProfiles();
  }

  protected async loadProfiles(): Promise<void> {
    this.error.set('');
    try {
      this.profiles.set(await firstValueFrom(this.api.getProfiles()));
    } catch (error) {
      this.error.set(this.getErrorMessage(error));
    }
  }

  protected async createProfile(): Promise<void> {
    this.saving.set(true);
    this.error.set('');
    this.message.set('');

    if (
      !this.form.name.trim() ||
      this.form.age === null ||
      this.form.height_cm === null ||
      this.form.weight_kg === null ||
      this.form.training_days_per_week === null
    ) {
      this.error.set('Please complete the required profile fields before saving.');
      this.saving.set(false);
      return;
    }

    if (
      this.form.age < 15 ||
      this.form.age > 80 ||
      this.form.height_cm < 100 ||
      this.form.height_cm > 250 ||
      this.form.weight_kg < 30 ||
      this.form.weight_kg > 300 ||
      this.form.training_days_per_week < 2 ||
      this.form.training_days_per_week > 6
    ) {
      this.error.set('Please enter values within the allowed ranges. Training days must be between 2 and 6.');
      this.saving.set(false);
      return;
    }

    try {
      const payload: UserProfileCreate = {
        ...this.form,
        name: this.form.name.trim(),
        age: this.form.age,
        height_cm: this.form.height_cm,
        weight_kg: this.form.weight_kg,
        training_days_per_week: this.form.training_days_per_week,
        equipment: this.splitCsv(this.equipmentText),
        limitations: this.splitCsv(this.limitationsText),
      };
      const created = await firstValueFrom(this.api.createProfile(payload));
      this.session.setActiveProfileId(created.id);
      this.message.set(`Profile created and activated: ${created.name}`);
      await this.loadProfiles();
    } catch (error) {
      this.error.set(this.getErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  protected setActiveProfile(profileId: string): void {
    this.session.setActiveProfileId(profileId);
    this.message.set(`Active profile switched to ${profileId}`);
    this.error.set('');
  }

  protected async deleteProfile(profile: UserProfile): Promise<void> {
    const confirmed = typeof window === 'undefined'
      ? true
      : window.confirm(`Delete profile "${profile.name}" and its related plans and logs?`);

    if (!confirmed) {
      return;
    }

    this.deletingProfileId.set(profile.id);
    this.error.set('');
    this.message.set('');

    try {
      await firstValueFrom(this.api.deleteProfile(profile.id));
      if (this.session.activeProfileId() === profile.id) {
        this.session.clearActiveProfileId();
      }
      this.session.triggerDashboardRefresh();
      this.message.set(`Deleted profile: ${profile.name}`);
      await this.loadProfiles();
    } catch (error) {
      this.error.set(this.getErrorMessage(error));
    } finally {
      this.deletingProfileId.set('');
    }
  }

  private splitCsv(text: string): string[] {
    return text
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  private getErrorMessage(error: unknown): string {
    if (typeof error === 'object' && error && 'message' in error) {
      return String(error.message);
    }

    return 'Unexpected error while saving or loading profiles.';
  }
}
