import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ApiService } from '../core/api.service';
import { SessionService } from '../core/session.service';

type ChatMessage = {
  role: 'user' | 'assistant';
  text: string;
};

@Component({
  selector: 'app-coach-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="coach-layout">
      <article class="chat-panel">
        <div class="header-row">
          <div>
            <p class="eyebrow">Coach Chat</p>
            <h3>Real chat endpoint, cleaner product UI</h3>
          </div>
          <span class="chip">{{ session.activeProfileId() ? 'Profile linked' : 'No profile selected' }}</span>
        </div>

        <div class="messages">
          @for (message of messages(); track $index) {
            <div class="message" [class.assistant]="message.role === 'assistant'">
              <span class="role">{{ message.role === 'assistant' ? 'Coach' : 'You' }}</span>
              <p class="message-body">{{ message.text }}</p>
            </div>
          } @empty {
            <p class="empty-copy">Start a coaching conversation to generate plans or refine nutrition.</p>
          }
        </div>

        @if (planSavedNotice()) {
          <div class="plan-notice">
            <div>
              <strong>Plan saved successfully.</strong>
              <p>The latest generated plan is now available in the Plan page.</p>
            </div>
            <a routerLink="/plan" class="notice-link">Open Plan</a>
          </div>
        }

        <div class="composer">
          <input type="text" [(ngModel)]="prompt" placeholder="Ask for a workout plan, nutrition help, or adjustments..." />
          <button type="button" (click)="sendPrompt()" [disabled]="sending()">
            {{ sending() ? 'Sending...' : 'Send Prompt' }}
          </button>
        </div>

        @if (error()) {
          <p class="feedback error">{{ error() }}</p>
        }
      </article>

      <article class="side-panel">
        <p class="eyebrow">Quick Prompts</p>
        <h3>Useful guided actions</h3>
        <div class="prompt-list">
          @for (item of prompts; track item.title) {
            <button type="button" class="prompt-card" (click)="usePrompt(item.text)">
              <strong>{{ item.title }}</strong>
              <span>{{ item.text }}</span>
            </button>
          }
        </div>
      </article>
    </section>
  `,
  styles: `
    :host { display: block; }
    .coach-layout { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(280px, 0.85fr); gap: 24px; }
    .chat-panel, .side-panel {
      background: rgba(255,255,255,0.76); border: 1px solid rgba(118,139,127,0.16);
      border-radius: 28px; padding: 26px; box-shadow: 0 20px 45px rgba(24, 46, 37, 0.06);
    }
    .eyebrow { margin: 0 0 8px; font-size: 0.76rem; letter-spacing: 0.14em; text-transform: uppercase; color: #d06f1e; font-weight: 700; }
    h3, p { margin: 0; }
    h3 { font-size: 1.8rem; line-height: 1.08; letter-spacing: -0.04em; font-family: "Sora", "Avenir Next", sans-serif; }
    .header-row { display: flex; justify-content: space-between; gap: 16px; align-items: center; }
    .chip { border-radius: 999px; padding: 8px 12px; font-size: 0.82rem; font-weight: 700; background: rgba(45,122,88,0.1); color: #276d50; }
    .messages { display: grid; gap: 14px; margin-top: 22px; min-height: 280px; }
    .message { max-width: 82%; padding: 16px 18px; border-radius: 20px; background: rgba(242, 247, 244, 0.95); }
    .message.assistant { margin-left: auto; background: linear-gradient(145deg, #173d33, #245344); color: #eef8f2; }
    .role { display: block; margin-bottom: 8px; font-size: 0.82rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.82; }
    .message-body, .empty-copy, .prompt-card span { line-height: 1.7; }
    .message-body { white-space: pre-wrap; overflow-wrap: anywhere; }
    .plan-notice {
      margin-top: 18px; padding: 14px 16px; border-radius: 18px;
      background: rgba(244, 249, 246, 0.96); border: 1px solid rgba(45,122,88,0.16);
      display: flex; justify-content: space-between; gap: 16px; align-items: center;
    }
    .plan-notice strong, .plan-notice p { display: block; margin: 0; }
    .plan-notice p { margin-top: 4px; color: #60736c; }
    .notice-link {
      text-decoration: none; border-radius: 999px; padding: 10px 14px; font-weight: 700;
      background: rgba(45,122,88,0.12); color: #276d50;
    }
    .composer { display: flex; gap: 12px; margin-top: 20px; }
    .composer input {
      flex: 1; border-radius: 18px; border: 1px solid rgba(118,139,127,0.18); padding: 14px 15px;
      background: rgba(251,252,250,0.92); color: #163428;
    }
    .composer button, .prompt-card { border: none; border-radius: 18px; font: inherit; cursor: pointer; }
    .composer button { padding: 0 18px; font-weight: 700; color: #fff9f4; background: linear-gradient(135deg, #ef7f45, #d95d39); }
    .prompt-list { display: grid; gap: 14px; margin-top: 22px; }
    .prompt-card { text-align: left; padding: 16px; background: rgba(248,250,249,0.9); border: 1px solid rgba(118,139,127,0.12); }
    .prompt-card strong, .prompt-card span { display: block; }
    .prompt-card strong { color: #17382c; margin-bottom: 6px; }
    .prompt-card span, .empty-copy { color: #60736c; }
    .feedback.error { margin-top: 14px; color: #b64c2c; font-weight: 600; }
    @media (max-width: 960px) { .coach-layout { grid-template-columns: 1fr; } }
    @media (max-width: 640px) { .header-row, .composer, .plan-notice { flex-direction: column; align-items: flex-start; } .message { max-width: 100%; } .composer button { width: 100%; padding: 14px 18px; } }
  `
})
export class CoachPageComponent {
  protected readonly session = inject(SessionService);
  private readonly api = inject(ApiService);

  protected readonly messages = signal<ChatMessage[]>([]);
  protected readonly planSavedNotice = signal(false);
  protected readonly sending = signal(false);
  protected readonly error = signal('');
  protected prompt =
    'Create a workout plan for this week based on my profile, goals, available equipment, and recent activity.';
  private pendingProfile: Record<string, unknown> = {};

  protected readonly prompts = [
    {
      title: 'Generate next week',
      text: 'Generate and save my next week workout plan using my profile, recent adherence, and recovery context.',
    },
    {
      title: 'Adjust nutrition',
      text: 'Suggest simple meal adjustments to improve protein intake while keeping calories controlled.',
    },
    {
      title: 'Review progress',
      text: 'Review my recent logs and summarize what should change next.',
    },
  ];

  protected usePrompt(text: string): void {
    this.prompt = text;
  }

  protected async sendPrompt(): Promise<void> {
    const message = this.prompt.trim();
    if (!message) {
      return;
    }

    this.sending.set(true);
    this.error.set('');
    this.planSavedNotice.set(false);
    this.messages.update((items) => [...items, { role: 'user', text: message }]);

    try {
      const response = await firstValueFrom(
        this.api.sendChat(message, this.session.activeProfileId(), this.pendingProfile)
      );
      this.pendingProfile = (response.pending_profile as Record<string, unknown>) || {};
      if (response.created_profile_id) {
        this.session.setActiveProfileId(response.created_profile_id);
      }
      this.messages.update((items) => [...items, { role: 'assistant', text: response.answer }]);
      if (this.session.activeProfileId() && this.isPlanPrompt(message)) {
        try {
          await firstValueFrom(this.api.getLatestPlan(this.session.activeProfileId()!));
          this.session.triggerDashboardRefresh();
          this.planSavedNotice.set(true);
        } catch {
          this.planSavedNotice.set(false);
        }
      }
      this.prompt = '';
    } catch (error) {
      this.error.set(this.getErrorMessage(error));
    } finally {
      this.sending.set(false);
    }
  }

  private getErrorMessage(error: unknown): string {
    if (typeof error === 'object' && error && 'message' in error) {
      return String(error.message);
    }

    return 'Unexpected error while sending the prompt.';
  }

  private isPlanPrompt(message: string): boolean {
    const text = message.toLowerCase();
    return [
      'workout plan',
      'training plan',
      'weekly plan',
      'exercise plan',
      'routine',
      'split',
      'program',
      'create a plan',
      'generate'
    ].some((keyword) => text.includes(keyword));
  }
}
