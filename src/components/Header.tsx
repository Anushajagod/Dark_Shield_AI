import React from 'react';
import { Moon, Shield, Sun } from 'lucide-react';
import { TabId } from '../types/darkshield';

interface HeaderProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  pendingQueueCount: number;
}

const NAV_TABS: Array<{ id: TabId; label: string; shortLabel: string }> = [
  { id: 'overview', label: 'Executive Overview', shortLabel: 'Overview' },
  { id: 'scanner', label: 'Live Trust Scanner', shortLabel: 'Scanner' },
  { id: 'simulator', label: 'Threshold & Friction Simulator', shortLabel: 'Simulator' },
  { id: 'queue', label: 'Audit Queue Inspector', shortLabel: 'Audit Queue' },
  { id: 'architecture', label: 'Architecture & QA', shortLabel: 'Architecture' },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  isDark,
  onToggleTheme,
  pendingQueueCount,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand + Runtime Status Badge */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-white dark:bg-blue-600">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="flex items-center gap-2.5">
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap dark:text-slate-100">
                DarkShield AI
              </span>
              <span className="hidden sm:inline-flex items-center rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                Local Engine · No Live Scraping
              </span>
            </div>
          </div>

          {/* Primary Navigation (Desktop) */}
          <nav
            aria-label="Primary sections"
            className="hidden xl:flex items-center gap-1"
          >
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`relative flex items-center gap-1.5 px-3 py-2 text-sm font-medium whitespace-nowrap shrink-0 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    isActive
                      ? 'text-blue-700 bg-blue-50 dark:text-blue-300 dark:bg-blue-950/60'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-900'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span>{tab.label}</span>
                  {tab.id === 'queue' && pendingQueueCount > 0 && (
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-blue-700 dark:text-blue-300">
                      ({pendingQueueCount})
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Dark Mode Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {isDark ? (
                <>
                  <Sun className="h-4 w-4" aria-hidden="true" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4" aria-hidden="true" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Secondary scrollable nav bar for tablet & mobile */}
        <nav
          aria-label="Primary sections mobile"
          className="flex xl:hidden items-center gap-1 overflow-x-auto pb-2.5 pt-1 -mx-1 px-1"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'text-blue-700 bg-blue-50 dark:text-blue-300 dark:bg-blue-950/60'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-900'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
                {tab.id === 'queue' && pendingQueueCount > 0 && (
                  <span className="font-mono text-[11px] font-semibold tabular-nums">
                    ({pendingQueueCount})
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
