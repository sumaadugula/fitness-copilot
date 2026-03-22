import { CommonModule } from '@angular/common';
import { Component, effect, inject, OnDestroy, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { ApiService } from '../core/api.service';
import { FoodEstimate, FoodLog, FoodPhotoEstimateRequest } from '../core/api.models';
import { formatDisplayDate, getLocalDateKey } from '../core/date.utils';
import { SessionService } from '../core/session.service';

interface MealPhotoPreview {
  file: File;
  name: string;
  url: string;
}

@Component({
  selector: 'app-food-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (!session.hasActiveProfile()) {
      <section class="empty-state">
        <p class="eyebrow">Food</p>
        <h3>Select a profile to estimate meals and save food logs.</h3>
      </section>
    } @else {
      <section class="food-grid">
        <article class="panel estimator">
          <div class="header-row">
            <div>
              <p class="eyebrow">Photo-Based Estimator</p>
              <h3>Capture the details that make calorie and macro estimates more accurate.</h3>
            </div>
            <span class="chip">Design-ready</span>
          </div>
          <p class="intro">
            Photos help, but the strongest estimates still need portion clues, ingredients, cooking context,
            and whether you ate the full serving.
          </p>

          <div class="field-grid">
            <label class="upload-box full-span">
              <span>Meal photos</span>
              <input
                type="file"
                accept="image/*"
                multiple
                (change)="onMealPhotosSelected($event)"
              />
              <small>Upload one to three images if possible: top-down, side angle, and any nutrition label.</small>
            </label>

            @if (mealPhotoPreviews().length) {
              <div class="photo-grid full-span">
                @for (photo of mealPhotoPreviews(); track photo.url) {
                  <div class="photo-card">
                    <img [src]="photo.url" [alt]="photo.name" />
                    <span>{{ photo.name }}</span>
                  </div>
                }
              </div>
            }

            <label class="full-span">
              <span>What is in the meal?</span>
              <textarea
                rows="4"
                [(ngModel)]="mealDescription"
                name="mealDescription"
                placeholder="Example: one bowl rajma rice with cucumber salad and a spoon of pickle"
              ></textarea>
            </label>

            <label>
              <span>Meal type</span>
              <select [(ngModel)]="mealType" name="mealType">
                <option value="">Select meal type</option>
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </select>
            </label>

            <label>
              <span>Date</span>
              <input type="date" [(ngModel)]="foodDate" name="foodDate" />
            </label>

            <label>
              <span>Serving clue</span>
              <input
                type="text"
                [(ngModel)]="portionHint"
                name="portionHint"
                placeholder="1 plate, 2 idlis, 1 cup rice, medium bowl"
              />
            </label>

            <label>
              <span>How much did you eat?</span>
              <select [(ngModel)]="amountEaten" name="amountEaten">
                <option value="all">Finished all of it</option>
                <option value="most">Ate most of it</option>
                <option value="half">About half</option>
                <option value="small_taste">Only a small taste</option>
              </select>
            </label>

            <label>
              <span>Meal source</span>
              <select [(ngModel)]="mealSource" name="mealSource">
                <option value="">Select source</option>
                <option value="homemade">Homemade</option>
                <option value="restaurant">Restaurant</option>
                <option value="packaged">Packaged</option>
                <option value="buffet">Buffet or shared serving</option>
              </select>
            </label>

            <label>
              <span>Cooking method</span>
              <input
                type="text"
                [(ngModel)]="cookingMethod"
                name="cookingMethod"
                placeholder="Steamed, pan-fried, deep-fried, baked, sauteed"
              />
            </label>

            <label>
              <span>Main visible ingredients</span>
              <input
                type="text"
                [(ngModel)]="visibleIngredientsInput"
                name="visibleIngredientsInput"
                placeholder="Rice, chicken, dal, paneer, broccoli"
              />
            </label>

            <label>
              <span>Hidden additions</span>
              <input
                type="text"
                [(ngModel)]="hiddenAdditionsInput"
                name="hiddenAdditionsInput"
                placeholder="Oil, butter, ghee, dressing, cheese, sugar"
              />
            </label>

            <label class="full-span">
              <span>Packaged label or brand details</span>
              <textarea
                rows="3"
                [(ngModel)]="packagedLabelDetails"
                name="packagedLabelDetails"
                placeholder="Brand, serving size, or nutrient label details if available"
              ></textarea>
            </label>
          </div>

          <div class="actions">
            <button type="button" class="primary-button" (click)="estimateMeal()" [disabled]="estimating()">
              {{ estimating() ? 'Estimating...' : 'Estimate From Inputs' }}
            </button>
            <button type="button" class="ghost-button" (click)="resetEstimate()">Clear</button>
          </div>

          @if (error()) {
            <p class="feedback error">{{ error() }}</p>
          }
          @if (message()) {
            <p class="feedback">{{ message() }}</p>
          }
        </article>

        <article class="panel output">
          <div class="header-row">
            <div>
              <p class="eyebrow">What The Model Needs</p>
              <h3>Request contract and estimate output</h3>
            </div>
            @if (requestPreview()) {
              <span class="chip">{{ requestPreview()!.photo_count }} photo(s)</span>
            }
          </div>

          @if (draft()) {
            <div class="macro-grid">
              <div class="macro-card">
                <span>Calories</span>
                <strong>{{ draft()!.calories }} kcal</strong>
                <small>Estimated intake</small>
              </div>
              <div class="macro-card">
                <span>Protein</span>
                <strong>{{ draft()!.protein_g }} g</strong>
                <small>Estimated protein</small>
              </div>
              <div class="macro-card">
                <span>Carbs</span>
                <strong>{{ draft()!.carbs_g }} g</strong>
                <small>Estimated carbs</small>
              </div>
              <div class="macro-card">
                <span>Fats</span>
                <strong>{{ draft()!.fats_g }} g</strong>
                <small>Estimated fats</small>
              </div>
              <div class="macro-card">
                <span>Fiber</span>
                <strong>{{ draft()!.fiber_g ?? 0 }} g</strong>
                <small>Estimated fiber</small>
              </div>
              <div class="macro-card">
                <span>Sugar</span>
                <strong>{{ draft()!.sugar_g ?? 0 }} g</strong>
                <small>Estimated sugar</small>
              </div>
              <div class="macro-card">
                <span>Sodium</span>
                <strong>{{ draft()!.sodium_mg ?? 0 }} mg</strong>
                <small>Estimated sodium</small>
              </div>
              <div class="macro-card">
                <span>Confidence</span>
                <strong>{{ draft()!.confidence || 'medium' }}</strong>
                <small>Model confidence</small>
              </div>
            </div>

            <div class="detail-grid">
              <div class="detail-card">
                <span class="detail-label">Estimate assumptions</span>
                <p>{{ assumptionSummary() }}</p>
              </div>
              <div class="detail-card">
                <span class="detail-label">Suggested save name</span>
                <input
                  type="text"
                  [(ngModel)]="foodName"
                  name="foodName"
                  placeholder="Meal name for history and dashboard"
                />
              </div>
            </div>

            @if (micronutrientGroups().length) {
              <div class="micronutrient-panel">
                <div class="request-header">
                  <p class="eyebrow">Micronutrients</p>
                  <span class="pill">{{ micronutrientEntries().length }} estimated</span>
                </div>
                <div class="group-stack">
                  @for (group of micronutrientGroups(); track group.label) {
                    <section class="micro-group">
                      <div class="group-header">
                        <h4>{{ group.label }}</h4>
                        <span class="group-count">{{ group.items.length }}</span>
                      </div>
                      <div class="micronutrient-grid">
                        @for (item of group.items; track item.key) {
                          <div class="micro-card">
                            <span>{{ formatMicronutrientLabel(item.key) }}</span>
                            <strong>{{ formatMicronutrientValue(item.key, item.value) }}</strong>
                          </div>
                        }
                      </div>
                    </section>
                  }
                </div>
              </div>
            }

            <div class="save-box">
              <button type="button" class="primary-button" (click)="saveFoodLog()" [disabled]="saving()">
                {{ saving() ? 'Saving...' : 'Save Food Log' }}
              </button>
            </div>
          } @else {
            <p class="empty-copy">Add meal details and optional photos to build a better estimate request.</p>
          }

          @if (requestPreview()) {
            <div class="request-panel">
              <div class="request-header">
                <p class="eyebrow">Payload Preview</p>
                <span class="pill">Ready for a future vision endpoint</span>
              </div>
              <pre>{{ requestPreviewText() }}</pre>
              <p class="request-note">
                Current app behavior: these fields and uploaded photos are sent to the AI service as a multipart
                request, so the estimate can use both image context and structured meal details.
              </p>
            </div>
          }
        </article>

        <article class="panel recent wide">
          <p class="eyebrow">Recent Food Logs</p>
          <h3>Latest saved entries</h3>
          <div class="recent-list">
            @for (item of logs(); track item.id) {
              <div class="recent-row">
                <div>
                  <strong>{{ item.food_name }}</strong>
                  <p>{{ formatDate(item.date) }} · {{ item.meal_type }}</p>
                </div>
                <div class="log-metrics">
                  <span class="pill">{{ item.calories }} kcal</span>
                  <span class="metric-text">
                    {{ item.protein_g || 0 }}P · {{ item.carbs_g || 0 }}C · {{ item.fats_g || 0 }}F
                  </span>
                </div>
              </div>
              @if (micronutrientLogPreview(item).length) {
                <p class="micro-preview">{{ micronutrientLogPreview(item).join(' · ') }}</p>
              }
            } @empty {
              <p class="empty-copy">No saved food entries yet.</p>
            }
          </div>
        </article>
      </section>
    }
  `,
  styles: `
    :host { display: block; }
    .food-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 24px; }
    .panel, .empty-state {
      grid-column: span 6; background: rgba(255,255,255,0.76); border: 1px solid rgba(118,139,127,0.16);
      border-radius: 28px; padding: 26px; box-shadow: 0 20px 45px rgba(24, 46, 37, 0.06);
    }
    .wide { grid-column: span 12; }
    .eyebrow { margin: 0 0 8px; font-size: 0.76rem; letter-spacing: 0.14em; text-transform: uppercase; color: #d06f1e; font-weight: 700; }
    h3, p { margin: 0; }
    h3 { font-size: 1.8rem; line-height: 1.08; letter-spacing: -0.04em; font-family: "Sora", "Avenir Next", sans-serif; }
    .intro { margin-top: 12px; color: #60736c; line-height: 1.7; }
    .header-row, .actions, .request-header { display: flex; justify-content: space-between; gap: 12px; align-items: center; }
    .actions { margin-top: 18px; justify-content: flex-start; flex-wrap: wrap; }
    .field-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 22px; }
    .field-grid label, .save-box, .detail-card { display: grid; gap: 8px; }
    .full-span { grid-column: 1 / -1; }
    .upload-box {
      border: 1px dashed rgba(39, 109, 80, 0.28); border-radius: 22px; padding: 18px;
      background: rgba(248, 250, 249, 0.9);
    }
    .upload-box small, .empty-copy, .request-note, .metric-text, .recent-row p, .detail-card p {
      color: #687b73;
    }
    .upload-box input[type="file"] { padding: 10px 0 0; border: none; background: transparent; }
    .photo-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .photo-card {
      display: grid; gap: 10px; padding: 12px; border-radius: 20px; background: rgba(248,250,249,0.9);
      border: 1px solid rgba(118,139,127,0.12);
    }
    .photo-card img { width: 100%; aspect-ratio: 1.1; object-fit: cover; border-radius: 16px; }
    .photo-card span, .detail-label, .macro-card span { color: #355247; font-weight: 600; }
    textarea, input, select {
      width: 100%; border-radius: 18px; border: 1px solid rgba(118,139,127,0.18); padding: 14px 15px;
      background: rgba(251,252,250,0.92); color: #163428; resize: vertical; font: inherit;
    }
    .primary-button, .ghost-button {
      border-radius: 999px; padding: 12px 18px; font: inherit; font-weight: 700; cursor: pointer;
    }
    .primary-button { border: none; background: linear-gradient(135deg, #ef7f45, #d95d39); color: #fff9f4; }
    .ghost-button { border: 1px solid rgba(22, 61, 52, 0.12); background: rgba(255,255,255,0.76); color: #214d40; }
    .chip, .pill {
      border-radius: 999px; padding: 8px 12px; font-size: 0.82rem; font-weight: 700;
      background: rgba(45,122,88,0.1); color: #276d50;
    }
    .macro-grid, .detail-grid {
      display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-top: 20px;
    }
    .micronutrient-panel { margin-top: 18px; }
    .group-stack { display: grid; gap: 14px; margin-top: 12px; }
    .micro-group {
      padding: 16px; border-radius: 20px; background: rgba(248,250,249,0.9); border: 1px solid rgba(118,139,127,0.12);
    }
    .group-header { display: flex; justify-content: space-between; gap: 12px; align-items: center; margin-bottom: 12px; }
    .group-header h4 { margin: 0; font-size: 1rem; color: #17382c; }
    .group-count { color: #687b73; font-weight: 700; font-size: 0.86rem; }
    .micronutrient-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 12px; }
    .macro-card, .save-box, .recent-row, .request-panel, .detail-card {
      padding: 16px; border-radius: 20px; background: rgba(248,250,249,0.9); border: 1px solid rgba(118,139,127,0.12);
    }
    .micro-card { padding: 14px; border-radius: 18px; background: rgba(248,250,249,0.9); border: 1px solid rgba(118,139,127,0.12); }
    .macro-card small { display: block; color: #687b73; }
    .macro-card strong { display: block; margin: 8px 0 4px; font-size: 1.7rem; letter-spacing: -0.04em; }
    .micro-card span { display: block; color: #687b73; }
    .micro-card strong { display: block; margin-top: 8px; font-size: 1rem; color: #163428; }
    .save-box, .recent-list { display: grid; gap: 14px; margin-top: 16px; }
    .recent-row { display: flex; justify-content: space-between; gap: 16px; align-items: center; }
    .log-metrics { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; justify-content: flex-end; }
    .micro-preview { margin-top: 8px; color: #687b73; line-height: 1.5; }
    .feedback { margin-top: 14px; color: #276d50; font-weight: 600; }
    .feedback.error { color: #b64c2c; }
    .request-panel { margin-top: 18px; }
    .request-panel pre {
      margin: 12px 0 0; padding: 14px; border-radius: 16px; background: #17372c; color: #eef7f2;
      font-size: 0.88rem; overflow-x: auto; white-space: pre-wrap; word-break: break-word;
    }
    .request-note { margin-top: 12px; line-height: 1.65; }
    @media (max-width: 1100px) {
      .panel, .wide { grid-column: span 12; }
    }
    @media (max-width: 720px) {
      .field-grid, .macro-grid, .detail-grid, .photo-grid, .micronutrient-grid { grid-template-columns: 1fr; }
      .header-row, .request-header, .recent-row { flex-direction: column; align-items: flex-start; }
      .log-metrics { justify-content: flex-start; }
    }
  `
})
export class FoodPageComponent implements OnDestroy {
  protected readonly session = inject(SessionService);
  private readonly api = inject(ApiService);

  protected readonly draft = signal<FoodEstimate | null>(null);
  protected readonly logs = signal<FoodLog[]>([]);
  protected readonly estimating = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly mealPhotoPreviews = signal<MealPhotoPreview[]>([]);
  protected readonly requestPreview = signal<FoodPhotoEstimateRequest | null>(null);
  protected readonly requestPreviewText = signal('');

  protected mealDescription = '';
  protected mealType = '';
  protected foodDate = getLocalDateKey();
  protected foodName = '';
  protected portionHint = '';
  protected amountEaten: FoodPhotoEstimateRequest['amount_eaten'] = 'all';
  protected mealSource = '';
  protected cookingMethod = '';
  protected visibleIngredientsInput = '';
  protected hiddenAdditionsInput = '';
  protected packagedLabelDetails = '';

  constructor() {
    effect(() => {
      const profileId = this.session.activeProfileId();
      if (!profileId) {
        this.logs.set([]);
        return;
      }

      void this.loadLogs(profileId);
    });
  }

  ngOnDestroy(): void {
    this.clearMealPhotoPreviews();
  }

  protected onMealPhotosSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []).slice(0, 3);

    this.clearMealPhotoPreviews();
    this.mealPhotoPreviews.set(
      files.map((file) => ({
        file,
        name: file.name,
        url: URL.createObjectURL(file),
      }))
    );
  }

  protected async estimateMeal(): Promise<void> {
    const profileId = this.session.activeProfileId();
    const request = this.buildEstimateRequest(profileId);

    if (!request) {
      return;
    }

    this.estimating.set(true);
    this.error.set('');
    this.message.set('');
    this.requestPreview.set(request);
    this.requestPreviewText.set(JSON.stringify(request, null, 2));

    try {
      const estimate = await firstValueFrom(
        this.api.estimateFoodFromPhotos(
          request,
          this.mealPhotoPreviews().map((photo) => photo.file)
        )
      );
      this.draft.set(estimate);
      this.foodName = estimate.food_name;
      this.message.set(
        request.photo_count
          ? 'Photo-based estimate created with the uploaded meal context.'
          : 'Structured estimate created from the meal details you provided.'
      );
    } catch (error) {
      this.error.set(this.getErrorMessage(error));
    } finally {
      this.estimating.set(false);
    }
  }

  protected resetEstimate(): void {
    this.draft.set(null);
    this.requestPreview.set(null);
    this.requestPreviewText.set('');
    this.mealDescription = '';
    this.mealType = '';
    this.foodName = '';
    this.portionHint = '';
    this.amountEaten = 'all';
    this.mealSource = '';
    this.cookingMethod = '';
    this.visibleIngredientsInput = '';
    this.hiddenAdditionsInput = '';
    this.packagedLabelDetails = '';
    this.message.set('');
    this.error.set('');
    this.clearMealPhotoPreviews();
  }

  protected async saveFoodLog(): Promise<void> {
    const profileId = this.session.activeProfileId();
    const draft = this.draft();
    const request = this.requestPreview();
    if (!profileId || !draft || !request) {
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.message.set('');

    try {
      await firstValueFrom(
        this.api.saveFoodLog({
          user_id: profileId,
          date: this.foodDate,
          meal_type: request.meal_type,
          food_name: this.foodName || draft.food_name,
          calories: draft.calories,
          protein_g: draft.protein_g,
          carbs_g: draft.carbs_g,
          fats_g: draft.fats_g,
          fiber_g: draft.fiber_g ?? null,
          sugar_g: draft.sugar_g ?? null,
          sodium_mg: draft.sodium_mg ?? null,
          micronutrients: draft.micronutrients ?? {},
          notes: this.buildSaveNotes(draft.notes ?? ''),
        })
      );
      this.session.triggerDashboardRefresh();
      this.message.set('Food log saved successfully.');
      await this.loadLogs(profileId);
    } catch (error) {
      this.error.set(this.getErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  protected formatDate(dateText: string): string {
    return formatDisplayDate(dateText);
  }

  private buildEstimateRequest(profileId: string | null): FoodPhotoEstimateRequest | null {
    const description = this.mealDescription.trim();
    if (!description) {
      this.error.set('Add a short meal description so the estimate has some real context.');
      return null;
    }

    if (!this.mealType) {
      this.error.set('Select the meal type before estimating.');
      return null;
    }

    if (!this.mealSource) {
      this.error.set('Select whether the meal was homemade, restaurant, packaged, or buffet.');
      return null;
    }

    return {
      profile_id: profileId,
      date: this.foodDate,
      meal_type: this.mealType,
      description,
      portion_hint: this.portionHint.trim() || null,
      amount_eaten: this.amountEaten,
      meal_source: this.mealSource as FoodPhotoEstimateRequest['meal_source'],
      cooking_method: this.cookingMethod.trim() || null,
      visible_ingredients: this.parseCommaList(this.visibleIngredientsInput),
      hidden_additions: this.parseCommaList(this.hiddenAdditionsInput),
      packaged_label_details: this.packagedLabelDetails.trim() || null,
      photo_count: this.mealPhotoPreviews().length,
    };
  }

  private buildSaveNotes(existingNotes: string): string {
    const details = [
      existingNotes.trim(),
      this.draft()?.assumptions?.length ? `Assumptions: ${this.draft()!.assumptions!.join(', ')}` : '',
      this.draft()?.confidence ? `Confidence: ${this.draft()!.confidence}` : '',
      this.portionHint.trim() ? `Portion clue: ${this.portionHint.trim()}` : '',
      this.cookingMethod.trim() ? `Cooking method: ${this.cookingMethod.trim()}` : '',
      this.visibleIngredientsInput.trim() ? `Visible ingredients: ${this.visibleIngredientsInput.trim()}` : '',
      this.hiddenAdditionsInput.trim() ? `Hidden additions: ${this.hiddenAdditionsInput.trim()}` : '',
      this.packagedLabelDetails.trim() ? `Label details: ${this.packagedLabelDetails.trim()}` : '',
    ].filter(Boolean);

    return details.join(' | ');
  }

  private parseCommaList(value: string): string[] {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }

  protected assumptionSummary(): string {
    const estimate = this.draft();
    if (!estimate) {
      return 'No assumptions yet.';
    }

    const assumptions = estimate.assumptions?.length
      ? estimate.assumptions.join(', ')
      : estimate.notes || 'No extra assumptions were returned.';
    const confidence = estimate.confidence ? ` Confidence: ${estimate.confidence}.` : '';
    return `${assumptions}${confidence}`;
  }

  protected micronutrientEntries(): Array<{ key: string; value: number }> {
    const entries = Object.entries(this.draft()?.micronutrients ?? {});
    return entries
      .filter(([, value]) => Number.isFinite(value))
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, value]) => ({ key, value }));
  }

  protected micronutrientGroups(): Array<{
    label: string;
    items: Array<{ key: string; value: number }>;
  }> {
    const groups = new Map<string, Array<{ key: string; value: number }>>();

    for (const item of this.micronutrientEntries()) {
      const label = this.getMicronutrientGroup(item.key);
      const existing = groups.get(label) ?? [];
      existing.push(item);
      groups.set(label, existing);
    }

    return ['Vitamins', 'Minerals', 'Other']
      .map((label) => ({ label, items: groups.get(label) ?? [] }))
      .filter((group) => group.items.length > 0);
  }

  protected micronutrientLogPreview(item: FoodLog): string[] {
    return Object.entries(item.micronutrients ?? {})
      .slice(0, 4)
      .map(([key, value]) => `${this.formatMicronutrientLabel(key)} ${this.formatMicronutrientValue(key, value)}`);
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

  private clearMealPhotoPreviews(): void {
    for (const photo of this.mealPhotoPreviews()) {
      URL.revokeObjectURL(photo.url);
    }
    this.mealPhotoPreviews.set([]);
  }

  private async loadLogs(profileId: string): Promise<void> {
    try {
      this.logs.set(await firstValueFrom(this.api.getFoodLogs(profileId)));
    } catch {
      this.logs.set([]);
    }
  }

  private getErrorMessage(error: unknown): string {
    if (typeof error === 'object' && error && 'message' in error) {
      return String(error.message);
    }

    return 'Unexpected error while processing the food request.';
  }
}
