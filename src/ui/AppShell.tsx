import {
  Dumbbell,
  Home,
  Settings,
  Timer,
  TrendingUp,
  X,
} from 'lucide-react';
import type React from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { useApp } from '../app/AppContext';
import { RestTimerDock } from '../features/workout/RestTimerDock';
import { PatternGlyph } from './PatternGlyph';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const {
    profile,
    setLanguage,
    activeDraft,
    restDockVisible,
    openRestDock,
    closeRestDock,
    isDemoMode,
    exitDemoMode,
  } = useApp();
  const currentLang = profile?.language ?? 'ar';

  const navItems = [
    { to: '/', label: t('nav.today'), Icon: Home },
    {
      to: '/workout',
      label: t('nav.workout'),
      Icon: Dumbbell,
      hasLiveDot: Boolean(activeDraft),
    },
    { to: '/progress', label: t('nav.progress'), Icon: TrendingUp },
    { to: '/settings', label: t('nav.settings'), Icon: Settings },
  ];

  const phaseLabel =
    profile?.phase === 'build'
      ? t('app.phaseBuild')
      : profile?.phase === 'skills'
        ? t('app.phaseSkills')
        : t('app.phaseFoundation');

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] flex flex-col md:flex-row">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 md:start-0 bg-[var(--bg-deepest)] border-e hairline-border px-4 py-5 justify-between">
        <div>
          <div className="flex items-center gap-2.5 px-2 pb-6 border-b hairline-border">
            <PatternGlyph kind="brand" className="w-6 h-6 shrink-0" />
            <div className="min-w-0">
              <div className="text-[15px] font-semibold leading-tight text-[var(--text-primary)]">
                <bdi dir="ltr">{t('app.name')}</bdi>
              </div>
              <div className="text-[12px] text-[var(--text-muted)]">
                {phaseLabel}
              </div>
            </div>
          </div>

          <nav className="mt-4 flex flex-col gap-1">
            {navItems.map(({ to, label, Icon, hasLiveDot }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `h-10 px-3 rounded-[10px] flex items-center gap-2.5 text-[14px] font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-[var(--bg-raised)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]'
                  }`
                }
              >
                <Icon size={18} strokeWidth={1.5} className="shrink-0" />
                <span className="flex-1 truncate">{label}</span>
                {hasLiveDot && (
                  <span
                    className="w-2 h-2 rounded-full bg-[var(--accent)]"
                    aria-hidden="true"
                  />
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() =>
              restDockVisible ? closeRestDock() : openRestDock()
            }
            className={`w-full h-9 px-3 rounded-[8px] border text-[13px] font-medium transition-colors duration-150 flex items-center justify-between ${
              restDockVisible
                ? 'bg-[var(--bg-raised)] border-[var(--accent)] text-[var(--accent)]'
                : 'surface-raised text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Timer size={15} strokeWidth={1.5} />
              <span>{t('workout.restTimer')}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => void setLanguage(currentLang === 'ar' ? 'en' : 'ar')}
            className="w-full h-9 px-3 rounded-[8px] surface-raised text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150 flex items-center justify-between"
          >
            <span>{currentLang === 'ar' ? 'English' : 'العربية'}</span>
            <span className="font-mono-num text-[12px] text-[var(--text-muted)]">
              {currentLang === 'ar' ? 'EN' : 'AR'}
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="md:hidden sticky top-0 z-30 bg-[var(--bg-deepest)]/95 backdrop-blur-sm border-b hairline-border pt-safe">
        <div className="h-14 px-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <PatternGlyph kind="brand" className="w-5 h-5 shrink-0" />
            <span className="text-[15px] font-semibold">
              <bdi dir="ltr">{t('app.name')}</bdi>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={t('workout.restTimer')}
              onClick={() =>
                restDockVisible ? closeRestDock() : openRestDock()
              }
              className={`h-8 w-8 rounded-[8px] border flex items-center justify-center ${
                restDockVisible
                  ? 'bg-[var(--bg-raised)] border-[var(--accent)] text-[var(--accent)]'
                  : 'surface-raised text-[var(--text-secondary)]'
              }`}
            >
              <Timer size={16} strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={() => void setLanguage(currentLang === 'ar' ? 'en' : 'ar')}
              className="h-8 px-2.5 rounded-[8px] surface-raised text-[12px] font-medium font-mono-num text-[var(--text-secondary)]"
            >
              {currentLang === 'ar' ? 'EN' : 'AR'}
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main
        className={`flex-1 md:ms-60 ${
          restDockVisible ? 'pb-36 md:pb-24' : 'pb-24 md:pb-10'
        }`}
      >
        {isDemoMode && (
          <div className="bg-[var(--accent)]/15 border-b border-[var(--accent)]/40 px-4 py-2 flex items-center justify-between gap-2 text-[12px]">
            <span className="font-medium text-[var(--accent)]">
              {t('app.demoBanner')}
            </span>
            <button
              type="button"
              onClick={() => void exitDemoMode()}
              className="h-7 px-2.5 rounded-[6px] bg-[var(--bg-card)] border hairline-border text-[var(--text-primary)] font-medium inline-flex items-center gap-1"
            >
              <X size={13} strokeWidth={1.5} />
              <span>{t('app.exitDemo')}</span>
            </button>
          </div>
        )}
        <div className="max-w-3xl mx-auto px-4 py-5 md:px-8 md:py-7">
          {children}
        </div>
      </main>

      {/* Always-Visible Docked Rest Timer */}
      <RestTimerDock />

      {/* Mobile bottom tab bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--bg-deepest)]/95 backdrop-blur-sm border-t hairline-border pb-safe">
        <div className="grid grid-cols-4 h-16 px-2">
          {navItems.map(({ to, label, Icon, hasLiveDot }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 rounded-[10px] text-[12px] font-medium transition-colors duration-150 relative ${
                  isActive
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--text-muted)]'
                }`
              }
            >
              <div className="relative">
                <Icon size={18} strokeWidth={1.5} />
                {hasLiveDot && (
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] absolute -top-0.5 -end-1"
                    aria-hidden="true"
                  />
                )}
              </div>
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
