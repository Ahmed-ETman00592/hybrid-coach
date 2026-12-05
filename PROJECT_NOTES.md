# Hybrid Coach (v0.1)

- **Purpose:** Bilingual (AR RTL / EN LTR) iPhone-first PWA for Hybrid Calisthenics + Gym PPL training, weak-core progression ladders, and nutrition targets.
- **Commands:**
  - `npm run dev` (or `npm run dev -- --host` for iPhone Wi-Fi testing)
  - `npm test` (Vitest domain unit tests)
  - `npm run build` (`tsc --noEmit && vite build`)
- **Key files:**
  - `src/domain/`: pure TS coach, ladder, and nutrition logic + tests (no React)
  - `src/data/`: curated 37-exercise catalog and PPL + Core program slots
  - `src/db/`: Dexie IndexedDB schema + validated JSON backup export/import
  - `src/features/`: onboarding, today, workout (+ timestamp rest timer), library, settings
- **Do-not-break rules:**
  - Use Tailwind logical properties only (`ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`, `text-end`).
  - Support all 4 tracking types (`weight_reps`, `bodyweight_reps`, `assisted_or_weighted`, `time`).
  - Rest timer computes remaining time from `endsAtMs` timestamp (`visibilitychange` safe).
  - Keep all domain logic deterministic and covered by Vitest tests.
