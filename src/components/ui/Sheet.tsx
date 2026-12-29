import React, { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { X } from 'lucide-react';

interface SheetProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'md' | 'lg';
  /** Keep one height whatever the content, so controls stay put while it changes */
  tall?: boolean;
  id?: string;
}

/**
 * Every dialog in the app. Rises from the bottom edge on phones, centred on larger screens.
 * Mount it inside <AnimatePresence> to get the exit animation.
 */
export const Sheet: React.FC<SheetProps> = ({ title, subtitle, onClose, children, footer, size = 'md', tall = false, id }) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) panel.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const candidates: HTMLElement[] = Array.from(
        panel.querySelectorAll(
          'button:not(:disabled), input:not(:disabled), select, textarea, a[href], [tabindex="0"]'
        )
      );
      const focusable = candidates.filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      previous?.focus?.({ preventScroll: true });
    };
  }, []);

  // Browsers skip the blur event when a focused field is removed, so the keyboard would seem to stay open
  useLayoutEffect(() => {
    const panel = panelRef.current;
    return () => {
      const active = document.activeElement;
      if (active instanceof HTMLElement && panel?.contains(active)) active.blur();
    };
  }, []);

  return createPortal(
    <div className="absolute inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="absolute inset-0 bg-[#04100b]/75"
        onClick={onClose}
      />
      <motion.div
        ref={panelRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        initial={{ opacity: 0, y: 64 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 40, transition: { duration: 0.16, ease: 'easeIn' } }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        className={`relative flex max-h-[94%] w-full flex-col rounded-t-sheet bg-panel outline-none sm:max-h-[94%] sm:rounded-sheet ${
          size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-md'
        } ${tall ? 'h-[94%] sm:h-[min(94%,50rem)]' : ''}`}
      >
        <header className="flex items-start justify-between gap-3 px-5 pt-5 pb-4 sm:px-6">
          <div className="min-w-0 pt-1">
            <h2 id={titleId} className="display text-[1.375rem] text-balance break-words">
              {title}
            </h2>
            {subtitle && <p className="mt-1 text-[0.9375rem] leading-snug text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="-mr-1 inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-raised text-muted transition-colors hover:bg-raised-hover hover:text-ivory"
          >
            <X size={20} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 [scrollbar-color:var(--color-raised-hover)_transparent] [scrollbar-width:thin] sm:px-6">
          {children}
        </div>

        {footer ? (
          <footer className="flex gap-3 border-t border-line px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
            {footer}
          </footer>
        ) : (
          <div className="pb-[env(safe-area-inset-bottom)]" />
        )}
      </motion.div>
    </div>,
    document.body
  );
};
