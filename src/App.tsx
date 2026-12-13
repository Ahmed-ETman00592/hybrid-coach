import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './app/AppContext';
import { LibraryPage } from './features/library/LibraryPage';
import { OnboardingFlow } from './features/onboarding/OnboardingFlow';
import { ProgressPage } from './features/progress/ProgressPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { TodayPage } from './features/today/TodayPage';
import { WorkoutPage } from './features/workout/WorkoutPage';
import { AppShell } from './ui/AppShell';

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
    return <OnboardingFlow />;
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<TodayPage />} />
        <Route path="/workout" element={<WorkoutPage />} />
        <Route path="/progress" element={<ProgressPage />} />
        <Route path="/library" element={<LibraryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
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
