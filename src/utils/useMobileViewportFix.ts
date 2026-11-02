import { useState, useEffect, useRef } from 'react';

/**
 * Forces WebKit (specifically iOS standalone PWA / Home Screen shortcut webclip mode)
 * to recalculate the root viewport height after keyboard dismissal.
 * 
 * Without this synchronous reflow on a full-height root element, iOS 17/18 WebKit
 * freezes the viewport at the shrunken (screen - keyboard) height, causing
 * bottom-fixed bars to float 300px above the bottom with a dead black band below,
 * and bob up and down during touch scrolling.
 */
export function forceWebKitViewportRestore() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  // 1. Reset any window-level scroll displacement caused by iOS virtual keyboard push
  if (window.scrollY !== 0) {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }

  // 2. If visualViewport offsetTop is non-zero, reset
  if (window.visualViewport && window.visualViewport.offsetTop > 0) {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }
}

/**
 * Hook to manage virtual keyboard states and prevent navigation displacement
 * on mobile devices, especially in iOS Home Screen Standalone PWA mode.
 */
export function useMobileViewportFix() {
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const isKeyboardOpenRef = useRef(false);
  const dismissalTimersRef = useRef<number[]>([]);

  useEffect(() => {
    isKeyboardOpenRef.current = isKeyboardOpen;
  }, [isKeyboardOpen]);

  useEffect(() => {
    const isInputElement = (el: EventTarget | null): boolean => {
      if (!el || !(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        el.isContentEditable ||
        el.getAttribute('role') === 'textbox'
      );
    };

    const clearTimers = () => {
      dismissalTimersRef.current.forEach((t) => window.clearTimeout(t));
      dismissalTimersRef.current = [];
    };

    const markKeyboardActive = () => {
      clearTimers();
      document.documentElement.classList.add('keyboard-open');
      document.body.classList.add('keyboard-open');
      if (!isKeyboardOpenRef.current) {
        setIsKeyboardOpen(true);
      }
    };

    const markKeyboardClosed = (delay = 140) => {
      clearTimers();

      const timer = window.setTimeout(() => {
        // If another input gained focus, abort
        const active = document.activeElement;
        if (isInputElement(active)) {
          return;
        }

        // Cleanly reset any keyboard push displacement
        forceWebKitViewportRestore();

        document.documentElement.classList.remove('keyboard-open');
        document.body.classList.remove('keyboard-open');
        setIsKeyboardOpen(false);
      }, delay);
      dismissalTimersRef.current.push(timer);
    };

    // 1. Touch & Focus detection: instant suppression on interaction
    const handleTouchStart = (e: TouchEvent) => {
      if (isInputElement(e.target)) {
        markKeyboardActive();
      } else if (isKeyboardOpenRef.current) {
        markKeyboardClosed(100);
      }
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (isInputElement(e.target)) {
        markKeyboardActive();
      }
    };

    const handleFocusOut = (e: FocusEvent) => {
      if (isInputElement(e.target)) {
        markKeyboardClosed(140);
      }
    };

    // 2. Visual Viewport tracking: monitor actual screen dimensions (resize only, NOT scroll)
    const handleVisualViewportChange = () => {
      if (!window.visualViewport) return;
      const vv = window.visualViewport;
      const windowHeight = window.innerHeight || document.documentElement.clientHeight;

      // Virtual keyboard takes up significant screen portion (> 75px)
      const isShrunk = vv.height < windowHeight - 75;

      if (isShrunk) {
        markKeyboardActive();
      } else if (isKeyboardOpenRef.current) {
        markKeyboardClosed(80);
      }
    };

    // 3. App resume & visibility changes (e.g. returning from app switcher or home screen)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const active = document.activeElement;
        if (!isInputElement(active)) {
          document.documentElement.classList.remove('keyboard-open');
          document.body.classList.remove('keyboard-open');
          setIsKeyboardOpen(false);
          forceWebKitViewportRestore();
        }
      }
    };

    document.addEventListener('touchstart', handleTouchStart, { passive: true, capture: true });
    document.addEventListener('focusin', handleFocusIn, { passive: true, capture: true });
    document.addEventListener('focusout', handleFocusOut, { passive: true, capture: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pageshow', handleVisibilityChange);

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleVisualViewportChange, { passive: true });
    }

    return () => {
      document.removeEventListener('touchstart', handleTouchStart, { capture: true });
      document.removeEventListener('focusin', handleFocusIn, { capture: true });
      document.removeEventListener('focusout', handleFocusOut, { capture: true });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pageshow', handleVisibilityChange);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleVisualViewportChange);
      }
      clearTimers();
      document.documentElement.classList.remove('keyboard-open');
      document.body.classList.remove('keyboard-open');
    };
  }, []);

  return { isKeyboardOpen };
}

