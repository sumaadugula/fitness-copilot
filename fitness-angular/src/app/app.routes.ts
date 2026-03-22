import { Routes } from '@angular/router';
import { CoachPageComponent } from './pages/coach-page.component';
import { DashboardPageComponent } from './pages/dashboard-page.component';
import { FoodPageComponent } from './pages/food-page.component';
import { HistoryPageComponent } from './pages/history-page.component';
import { LogsPageComponent } from './pages/logs-page.component';
import { PlanPageComponent } from './pages/plan-page.component';
import { ProfilePageComponent } from './pages/profile-page.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', component: DashboardPageComponent },
  { path: 'profile', component: ProfilePageComponent },
  { path: 'coach', component: CoachPageComponent },
  { path: 'plan', component: PlanPageComponent },
  { path: 'food', component: FoodPageComponent },
  { path: 'logs', component: LogsPageComponent },
  { path: 'history', component: HistoryPageComponent },
  { path: '**', redirectTo: 'dashboard' },
];
