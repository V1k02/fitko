import React from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { Dumbbell, Ruler, Settings2 } from 'lucide-react';

export type NavigationTab = 'workouts' | 'body' | 'settings';

interface NavigationProps {
  activeTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  isKeyboardOpen?: boolean;
  isHidden?: boolean;
}

const TABS: Array<{ id: NavigationTab; label: string; icon: React.ElementType }> = [
  { id: 'workouts', label: 'Train', icon: Dumbbell },
  { id: 'body', label: 'Body', icon: Ruler },
  { id: 'settings', label: 'Settings', icon: Settings2 },
];

export const Wordmark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`display text-[0.9375rem] tracking-normal text-ivory ${className}`}>LIFT.LOGIC</span>
);

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onSelectTab,
  isKeyboardOpen = false,
  isHidden = false,
}) => {
  const hideMobile = isKeyboardOpen || isHidden;

  const mobileNav = (
    <nav
      aria-label="Mobile navigation"
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ground pb-[env(safe-area-inset-bottom,0px)] md:hidden ${
        hideMobile ? 'nav-keyboard-hidden invisible' : ''
      }`}
      style={{ transform: 'translate3d(0, 0, 0)', WebkitBackfaceVisibility: 'hidden', backfaceVisibility: 'hidden' }}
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

  return (
    <>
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

      {typeof document !== 'undefined' ? createPortal(mobileNav, document.body) : mobileNav}
    </>
  );
};
