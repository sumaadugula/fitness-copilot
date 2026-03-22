import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SessionService } from './core/session.service';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly session = inject(SessionService);
  protected readonly navigation = [
    { label: 'Dashboard', route: '/dashboard', icon: '01' },
    { label: 'Profile', route: '/profile', icon: '02' },
    { label: 'Coach', route: '/coach', icon: '03' },
    { label: 'Plan', route: '/plan', icon: '04' },
    { label: 'Food', route: '/food', icon: '05' },
    { label: 'Logs', route: '/logs', icon: '06' },
    { label: 'History', route: '/history', icon: '07' },
  ];

  protected readonly primaryHeaderRoute = computed(() =>
    this.session.hasActiveProfile() ? '/plan' : '/profile'
  );

  protected readonly primaryHeaderLabel = computed(() =>
    this.session.hasActiveProfile() ? 'Generate Week' : 'Create Profile'
  );
}
