import React from 'react';
import { Wordmark } from './Navigation';

/** Sits over the scene. The gap above the title is where the photo gets to breathe. */
export const PageHeader: React.FC<{
  title: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
}> = ({ title, meta, actions }) => (
  <header className="pt-[max(0.75rem,env(safe-area-inset-top))] md:pt-24">
    <div className="flex min-h-12 items-center justify-between gap-3 md:hidden">
      <Wordmark />
      <div className="flex items-center gap-2">{actions}</div>
    </div>
    <div className="mt-20 flex items-end justify-between gap-6 md:mt-12">
      <div className="min-w-0 flex-1">
        {title}
        {meta && <p className="mt-2 text-[0.9375rem] leading-snug text-ivory/85">{meta}</p>}
      </div>
      <div className="hidden shrink-0 items-center gap-2 md:flex">{actions}</div>
    </div>
  </header>
);
