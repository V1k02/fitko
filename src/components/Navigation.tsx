import React from 'react';
import { motion } from 'motion/react';
import { Dumbbell, Ruler, Settings2 } from 'lucide-react';

export type NavigationTab = 'workouts' | 'body' | 'settings';

interface NavigationProps {
  activeTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
}

const TABS: Array<{ id: NavigationTab; label: string; icon: React.ElementType }> = [
  { id: 'workouts', label: 'Train', icon: Dumbbell },
  { id: 'body', label: 'Body', icon: Ruler },
  { id: 'settings', label: 'Settings', icon: Settings2 },
];

export const Wordmark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`display text-[0.9375rem] tracking-normal text-ivory ${className}`}>LIFT.LOGIC</span>
);

/** Scrolls away with the page. */
export const DesktopHeader: React.FC<NavigationProps> = ({ activeTab, onSelectTab }) => (
  <header className="absolute inset-x-0 top-0 z-30 hidden md:block">
    <div className="mx-auto flex h-20 max-w-5xl items-center justify-between px-8">
      <button type="button" onClick={() => onSelectTab('workouts')} aria-label="LIFT.LOGIC, go to Train">
        <Wordmark className="text-lg" />
      </button>
      <nav aria-label="Main navigation" className="flex gap-1">
        {TABS.map(({ id, label }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(id)}
              className={`min-h-11 rounded-control px-4 text-[0.9375rem] font-semibold transition-colors ${
                isActive ? 'bg-ivory text-ink' : 'text-ivory hover:bg-raised'
              }`}
            >
              {label}
            </button>
          );
        })}
      </nav>
    </div>
  </header>
);

/**
 * An ordinary block at the bottom of the app shell, deliberately not `position: fixed`: iOS moves
 * fixed layers when the keyboard opens in Home Screen mode and leaves them drifting afterwards.
 */
export const MobileNav: React.FC<NavigationProps & { isKeyboardOpen: boolean }> = ({
  activeTab,
  onSelectTab,
  isKeyboardOpen,
}) => (
  <nav
    aria-label="Mobile navigation"
    className={`relative z-20 shrink-0 border-t border-line bg-ground pb-[max(0px,calc(env(safe-area-inset-bottom,0px)-1.5rem))] md:hidden ${
      isKeyboardOpen ? 'invisible' : ''
    }`}
  >
    <div className="mx-auto grid max-w-md grid-cols-3">
      {TABS.map(({ id, label, icon: Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            aria-current={isActive ? 'page' : undefined}
            onClick={() => onSelectTab(id)}
            className={`relative flex min-h-16 flex-col items-center justify-center gap-1 transition-colors ${
              isActive ? 'text-ivory' : 'text-faint hover:text-muted'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="tab-marker"
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-x-8 -top-px h-0.5 rounded-full bg-ivory"
              />
            )}
            <Icon size={22} strokeWidth={isActive ? 2.2 : 1.8} />
            <span className="text-xs font-semibold">{label}</span>
          </button>
        );
      })}
    </div>
  </nav>
);
