import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUp, Check, AlertCircle } from 'lucide-react';

export interface Promotion {
  name: string;
  oldWeight: number;
  newWeight: number;
}

interface ToastsProps {
  promotion: Promotion | null;
  banner: { text: string; type: 'success' | 'error' } | null;
}

const enter = {
  initial: { opacity: 0, y: -28 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -16 },
  transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] as const },
};

/** Pinned to the top of the app shell, so messages are seen on every tab and at any scroll position. */
export const Toasts: React.FC<ToastsProps> = ({ promotion, banner }) =>
  createPortal(
    <div
      aria-live="polite"
      className="pointer-events-none absolute inset-x-0 top-0 z-[80] mx-auto flex max-w-md flex-col gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]"
    >
      <AnimatePresence>
        {promotion && (
          <motion.div
            key="promotion"
            {...enter}
            className="rounded-panel bg-gold p-5 text-gold-ink shadow-[0_20px_50px_-12px_rgb(0_0_0/0.7)]"
          >
            <p className="font-semibold">Every set hit. {promotion.name} goes up.</p>
            <p className="mt-2 flex items-baseline gap-3">
              <span className="figure text-5xl">{promotion.newWeight}</span>
              <span className="text-lg font-semibold">kg next time</span>
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-sm font-medium">
              <ArrowUp size={16} strokeWidth={2.5} aria-hidden="true" />
              from {promotion.oldWeight} kg
            </p>
          </motion.div>
        )}
        {banner && (
          <motion.div
            key="banner"
            {...enter}
            className="flex items-center gap-3 rounded-2xl bg-ivory px-4 py-3.5 text-[0.9375rem] font-medium text-ink shadow-[0_20px_50px_-12px_rgb(0_0_0/0.7)]"
          >
            {banner.type === 'success' ? (
              <Check size={20} strokeWidth={2.5} className="shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle size={20} strokeWidth={2.2} className="shrink-0 text-[#b3341a]" aria-hidden="true" />
            )}
            {banner.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    document.body
  );
