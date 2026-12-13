import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './app/AppContext';
import { TodayPage } from './features/today/TodayPage';
import { AppShell } from './ui/AppShell';

const LibraryPage = lazy(() =>
  import('./features/library/LibraryPage').then((m) => ({
    default: m.LibraryPage,
  })),
);
const NutritionPage = lazy(() =>
  import('./features/nutrition/NutritionPage').then((m) => ({
    default: m.NutritionPage,
  })),
);
const OnboardingFlow = lazy(() =>
  import('./features/onboarding/OnboardingFlow').then((m) => ({
    default: m.OnboardingFlow,
  })),
);
const SettingsPage = lazy(() =>
  import('./features/settings/SettingsPage').then((m) => ({
    default: m.SettingsPage,
  })),
);
const WorkoutPage = lazy(() =>
  import('./features/workout/WorkoutPage').then((m) => ({
    default: m.WorkoutPage,
  })),
);

function RouteFallback() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center text-[var(--text-muted)] text-[14px]">
      Hybrid Coach
    </div>
  );
}

function RootRouter() {
  const { ready, profile } = useApp();

  if (!ready) {
    return (
      <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center text-[var(--text-muted)] text-[14px]">
        Hybrid Coach
      </div>
    );
  }

  if (!profile) {
    return (
      <Suspense fallback={<RouteFallback />}>
        <OnboardingFlow />
      </Suspense>
    );
  }

  return (
    <AppShell>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<TodayPage />} />
          <Route path="/nutrition" element={<NutritionPage />} />
          <Route path="/workout" element={<WorkoutPage />} />
          <Route path="/progress" element={<Navigate to="/" replace />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppShell>
  );
}

export function App() {
  return (
    <HashRouter>
      <AppProvider>
        <RootRouter />
      </AppProvider>
    </HashRouter>
  );
}

export default App;
