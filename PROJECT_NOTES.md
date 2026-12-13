# Hybrid Coach (v1.1)

- **Purpose:** Bilingual (AR RTL / EN LTR) iPhone-first PWA for science-based **4-day Upper/Lower (A/B)** strength, mobility, Zone 2 heart health, and core stability tailored to Ahmed's real gym machines, Focus Mode workout flow, always-visible rest timer dock, and animated 3D technique GIFs.
- **Commands:**
  - `npm run dev` (or `npm run dev -- --host` for iPhone Wi-Fi testing)
  - `npm test` (Vitest domain + offline GIF/thumb asset checks)
  - `npm run build` (`tsc --noEmit && vite build`)
- **Key files:**
  - `src/domain/`: pure TS coach, double progression, RAMP warm-up ramp calculator, queue helpers, progress analytics, nutrition + tests (no React)
  - `src/data/`: 43 gym-matched exercises (`exercises.ts`), 4-day Upper/Lower A/B program (`program.ts`), RAMP warm-ups, Zone 2 cardio finishers, & stretches (`mobility.ts`)
  - `src/db/`: Dexie IndexedDB schema + validated JSON backup export/import
  - `src/features/`: `today`, `workout` (Focus Mode + RAMP + Zone 2 Cardio + `RestTimerDock`), `progress`, `library`, `settings`, `onboarding`
  - `public/exercises/` & `public/stretches/`: offline 3D anatomical `demo.gif` + `thumb.webp` per exercise/stretch
- **Do-not-break rules:**
  - Use Tailwind logical properties only (`ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`, `text-end`).
  - Support all 4 tracking types (`weight_reps`, `bodyweight_reps`, `assisted_or_weighted`, `time`).
  - Rest timer computes remaining time from `endsAtMs` timestamp persisted in `localStorage` (`visibilitychange` safe).
  - Keep all domain logic deterministic and covered by Vitest tests (`normalizeDayType` preserves legacy PPL compatibility).
