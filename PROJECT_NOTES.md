# Hybrid Coach (v2.0)

- **Purpose:** Bilingual (AR RTL / EN LTR) iPhone-first PWA for science-based **4-day Upper/Lower (A/B)** Swimmer V-Taper strength, desk-posture correction, 360° core, 3D RAMP warm-up, Zone 2 cardio, and zero-scale Egyptian Nutrition Studio.
- **Commands:**
  - `npm run dev` (or `npm run dev -- --host` for iPhone Wi-Fi testing)
  - `npm test` (Vitest domain, nutrition parser, recovery & offline GIF/thumb checks)
  - `npm run build` (`tsc --noEmit && vite build`)
- **Key files:**
  - `src/domain/`: pure TS coach (`coach.ts`), nutrition & calibration (`nutrition.ts`), Egyptian meal NLP + visual estimator (`mealParser.ts`), optional local Gemini Vision (`visionMeal.ts`), types (`types.ts`) + tests
  - `src/data/`: 65 FITGYM-matched exercises (`exercises.ts`), Foundation/Build 4-day program (`program.ts`), RAMP/Cardio/Stretches/`DESK_POSTURE_RESET` (`mobility.ts`), 50+ Egyptian household foods (`egyptianFoods.ts`)
  - `src/features/`: `today` (SCADA Command Center `TodayPage` with 72h muscle schematic, load trends & session logs + `PostureResetModal`), `nutrition` (`NutritionPage` + `SmartNutritionCard` + 14-point weight trend), `workout` (on-demand Focus Mode + `RestTimerDock` + PNG Share Card), `library`, `settings`, `onboarding` (`?preset=swimmer`)
- **Do-not-break rules:**
  - Tailwind logical properties only (`ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`, `text-end`) and GPU `.gauge-fill`.
  - Support all 4 tracking types (`weight_reps`, `bodyweight_reps`, `assisted_or_weighted`, `time`).
  - Rest timer uses persisted `endsAtMs` timestamp (`visibilitychange` safe).
  - Never bundle secrets in code; user Gemini key stays strictly in `localStorage`.
