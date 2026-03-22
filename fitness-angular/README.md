# Fitness Copilot Frontend

This is the Angular frontend for the Fitness Copilot project.

It provides the main product-style user experience for:

- dashboard and daily targets
- profile creation and profile switching
- AI coach chat
- workout plan review and progress logging
- food estimation and food logging
- workout/check-in logging
- daily history and nutrient review

## Tech Stack

- Angular 21
- standalone components
- Angular router
- FormsModule for page-level forms

## Routes

Main routes defined in [app.routes.ts](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-angular/src/app/app.routes.ts):

- `/dashboard`
- `/profile`
- `/coach`
- `/plan`
- `/food`
- `/logs`
- `/history`

## Backend Dependencies

The frontend expects:

- core API on `http://127.0.0.1:8000`
- AI service on `http://127.0.0.1:8001`

When running with Angular dev server, requests are proxied through:

- `/core-api`
- `/ai-api`

See [proxy.conf.json](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-angular/proxy.conf.json).

## Setup

Install dependencies:

```bash
cd /Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-angular
npm install
```

## Run Locally

Important: Angular 21 in this project is validated with Node 24.

If your global Node version is newer and unsupported, use:

```bash
cd /Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-angular
npx -y node@24 ./node_modules/@angular/cli/bin/ng serve
```

The app will be available at:

- `http://localhost:4200`

## Build

```bash
cd /Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-angular
npx -y node@24 ./node_modules/@angular/cli/bin/ng build
```

## Current Functional Areas

### Profile

- create profiles
- set active profile
- delete profiles and related records

### Dashboard

- daily and weekly calorie view
- net calories after workout burn
- protein target progress
- plan adherence
- recent workout and food activity

### Coach

- AI chat for planning and coaching
- workout-plan generation via AI service

### Plan

- load latest plan
- edit actual sets, reps, weight, difficulty, and notes
- mark exercises complete
- save and auto-log workouts for today

### Food

- photo-assisted meal estimation
- structured estimation inputs
- macros, fiber, sugar, sodium
- grouped micronutrients
- food log saving to backend

### Logs

- manual workout logging
- calories burned logging
- weekly check-ins

### History

- previous days grouped by date
- workout and food review
- day-level macro totals
- workout burn and net calorie view
- grouped micronutrient review

## Environment and Config

Development environment files:

- [environment.ts](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-angular/src/environments/environment.ts)
- [environment.development.ts](/Users/adugula.suma/Documents/2026/learning/fcp-apps/fitness-angular/src/environments/environment.development.ts)

## Known Notes

- The UI currently uses browser local storage to remember the active profile.
- Some workout calorie-burn values are user-entered; if missing, the app falls back to a simple estimate.
- Micronutrients are estimates and should be treated as approximate unless backed by label or ingredient detail.
