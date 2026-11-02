import React from 'react';
import { createPortal } from 'react-dom';
import { Dumbbell, Ruler, Settings2 } from 'lucide-react';

export type NavigationTab = 'workouts' | 'body' | 'settings';

interface NavigationProps {
  activeTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  quickStat?: string;
  isKeyboardOpen?: boolean;
  isHidden?: boolean;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onSelectTab,
  quickStat,
  isKeyboardOpen = false,
  isHidden = false,
}) => {
  const tabs: Array<{ id: NavigationTab; label: string; icon: React.ElementType }> = [
    { id: 'workouts', label: 'Lifts & Splits', icon: Dumbbell },
    { id: 'body', label: 'Body Tracker', icon: Ruler },
    { id: 'settings', label: 'Settings', icon: Settings2 },
  ];

  const shouldHide = isKeyboardOpen || isHidden;

  const mobileNav = (
    <nav
      aria-label="Mobile navigation"
      className={`md:hidden fixed inset-x-0 bottom-0 z-40 justify-center px-4 pointer-events-none transition-opacity duration-150 ${
        shouldHide ? 'opacity-0 pointer-events-none invisible nav-keyboard-hidden' : 'opacity-100 flex'
      }`}
      style={{
        paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))',
        WebkitTransform: 'translate3d(0, 0, 0)',
        transform: 'translate3d(0, 0, 0)',
        WebkitBackfaceVisibility: 'hidden',
        backfaceVisibility: 'hidden',
      }}
    >
      <div className="glass-nav rounded-full px-2 py-1.5 flex items-center justify-around w-full max-w-md pointer-events-auto shadow-2xl">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-full transition-all cursor-pointer relative min-w-[58px] ${
                isActive
                  ? 'text-white'
                  : 'text-white/50 hover:text-white/80 active:scale-95'
              }`}
            >
              {isActive && (
                <div className="absolute inset-0 bg-white/15 rounded-full border border-white/20 -z-10 animate-in fade-in zoom-in-95 duration-150" />
              )}
              <Icon
                size={19}
                className={`transition-transform duration-200 ${
                  isActive ? 'text-emerald-400 scale-110' : 'text-white/60'
                }`}
                strokeWidth={isActive ? 2.4 : 1.9}
              />
              <span
                className={`text-[9.5px] mt-0.5 tracking-tight ${
                  isActive ? 'font-bold text-white' : 'font-medium text-white/50'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );

  return (
    <>
      {/* ========================================================================= */}
      {/* Desktop / Tablet Top Glass Navigation Bar                                */}
      {/* ========================================================================= */}
      <header
        className={`hidden md:flex fixed top-4 inset-x-0 z-40 justify-center px-6 pointer-events-none transition-opacity duration-150 ${
          shouldHide ? 'opacity-0 pointer-events-none invisible' : 'opacity-100'
        }`}
      >
        <div className="glass-nav rounded-2xl px-5 py-2.5 flex items-center justify-between gap-8 max-w-4xl w-full pointer-events-auto">
          {/* Brand */}
          <button
            onClick={() => onSelectTab('workouts')}
            className="flex items-center gap-2.5 cursor-pointer text-left transition-opacity hover:opacity-90"
          >
            <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center border border-white/15">
              <Dumbbell size={16} className="text-emerald-400" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-white block leading-none">
                LIFT<span className="text-emerald-400">.</span>LOGIC
              </span>
              <span className="text-[10px] text-white/50 font-medium tracking-wide">
                Personal Log
              </span>
            </div>
          </button>

          {/* Center Tabs */}
          <nav className="flex items-center gap-1 bg-black/25 p-1 rounded-xl border border-white/5">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onSelectTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white/15 text-white shadow-sm border border-white/15'
                      : 'text-white/60 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon size={14} className={isActive ? 'text-emerald-400' : 'text-white/50'} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Quick Stat Pill */}
          {quickStat && (
            <div className="text-[11px] font-mono text-white/60 bg-white/5 px-2.5 py-1 rounded-lg border border-white/5">
              {quickStat}
            </div>
          )}
        </div>
      </header>

      {/* ========================================================================= */}
      {/* Mobile Floating Liquid Glass Bottom Bar (Rendered in document.body)      */}
      {/* ========================================================================= */}
      {typeof document !== 'undefined' ? createPortal(mobileNav, document.body) : mobileNav}
    </>
  );
};
