import { Injectable, computed, signal } from '@angular/core';

const ACTIVE_PROFILE_KEY = 'fitness-angular.active-profile-id';

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly activeProfileIdState = signal<string>(this.readStoredProfileId());
  private readonly dashboardRefreshState = signal(0);

  readonly activeProfileId = computed(() => this.activeProfileIdState());
  readonly hasActiveProfile = computed(() => !!this.activeProfileIdState());
  readonly dashboardRefreshVersion = computed(() => this.dashboardRefreshState());

  setActiveProfileId(profileId: string): void {
    const trimmed = profileId.trim();
    this.activeProfileIdState.set(trimmed);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ACTIVE_PROFILE_KEY, trimmed);
    }
  }

  clearActiveProfileId(): void {
    this.activeProfileIdState.set('');
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(ACTIVE_PROFILE_KEY);
    }
  }

  triggerDashboardRefresh(): void {
    this.dashboardRefreshState.update((value) => value + 1);
  }

  private readStoredProfileId(): string {
    if (typeof window === 'undefined') {
      return '';
    }

    return window.localStorage.getItem(ACTIVE_PROFILE_KEY) ?? '';
  }
}
