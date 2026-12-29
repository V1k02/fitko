import { useEffect, useLayoutEffect, useState } from 'react';

const NON_TEXT_INPUTS = ['button', 'checkbox', 'color', 'file', 'image', 'radio', 'range', 'reset', 'submit'];

/** Does focusing this element bring up the on-screen keyboard? */
const isTextField = (el: EventTarget | null): boolean => {
  if (el instanceof HTMLInputElement) return !NON_TEXT_INPUTS.includes(el.type);
  return el instanceof HTMLTextAreaElement || (el instanceof HTMLElement && el.isContentEditable);
};

const isIosHomeScreen = () => (navigator as Navigator & { standalone?: boolean }).standalone === true;

/**
 * Only the content area inside the app shell scrolls (see `.app-scroll`), so the document's own
 * resting position is always 0 and can be restored without losing the user's place.
 */
const restoreDocumentPosition = () => {
  const vv = window.visualViewport;
  // Leave a pinch-zoomed page alone: panning around it is intentional
  if (vv && Math.abs(vv.scale - 1) > 0.01) return;
  if (window.scrollY !== 0 || (vv && vv.offsetTop > 0)) {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }
};

/**
 * iOS slides the document up to reveal a focused field and can leave it there while still reporting
 * a scroll position of 0, which makes scrolling to 0 a no-op. Moving by a pixel first forces it back.
 */
const forceDocumentPosition = () => {
  const root = document.documentElement;
  const { overflow, height } = root.style;
  root.style.overflow = 'auto';
  root.style.height = 'calc(100% + 2px)';
  window.scrollTo({ top: 1, left: 0, behavior: 'instant' });
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  root.style.overflow = overflow;
  root.style.height = height;
};

/**
 * Status bar height by portrait screen height. Where two models share a screen height this is the
 * larger one: a few pixels too many only adds background below the tab bar, too few would cut it off.
 */
const STATUS_BAR: Record<number, number> = {
  568: 20, 667: 20, 736: 20,
  812: 50, 844: 47, 896: 48, 926: 47,
  852: 59, 932: 59,
  874: 62, 956: 62,
  912: 68,
};

/**
 * From the iPhone Home Screen the page starts below the opaque status bar, but the height iOS reports
 * for it is unreliable: the full screen at launch, too short after the keyboard closes, and still the
 * landscape height after turning back to portrait. In portrait the real height is always the screen
 * minus the status bar, so it is worked out instead of measured. This relies on
 * `apple-mobile-web-app-status-bar-style` staying "black" in index.html.
 */
const trackHomeScreenHeight = () => {
  const shortSide = Math.min(window.screen.width, window.screen.height);
  const longSide = Math.max(window.screen.width, window.screen.height);
  if (!isIosHomeScreen() || shortSide >= 600) return () => {};

  const root = document.documentElement;
  const portraitHeight = longSide - (STATUS_BAR[longSide] ?? 62);
  const update = () => {
    const isPortrait = root.clientWidth <= shortSide;
    // The status bar is hidden in landscape
    document.body.style.height = `${isPortrait ? portraitHeight : Math.min(root.clientHeight, shortSide)}px`;
  };

  update();
  // The root element fills the viewport, so this catches every change
  const observer = new ResizeObserver(update);
  observer.observe(root);
  return () => {
    observer.disconnect();
    document.body.style.height = '';
  };
};

/** Tracks the on-screen keyboard and keeps the document in place once it closes. */
export function useMobileViewportFix() {
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  useLayoutEffect(trackHomeScreenHeight, []);

  useEffect(() => {
    let timer = 0;

    // Also runs on viewport events: iOS keeps moving things as the keyboard slides away, after focus is lost
    const settle = () => {
      if (isTextField(document.activeElement)) return;
      setIsKeyboardOpen(false);
      restoreDocumentPosition();
    };

    const resetPosition = () => {
      if (!isTextField(document.activeElement)) forceDocumentPosition();
    };

    const onFocusIn = (e: FocusEvent) => {
      if (!isTextField(e.target)) return;
      window.clearTimeout(timer);
      setIsKeyboardOpen(true);
    };

    // Wait a moment, so moving from one field to the next does not count as closing
    const onFocusOut = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        settle();
        // Once the keyboard has finished sliding away
        if (isIosHomeScreen()) timer = window.setTimeout(resetPosition, 400);
      }, 120);
    };

    // iOS can also leave the document shifted after rotating
    const onRotate = () => {
      if (!isIosHomeScreen()) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        settle();
        resetPosition();
      }, 400);
    };

    const onResume = () => {
      if (document.visibilityState === 'visible') settle();
    };

    const vv = window.visualViewport;
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('pageshow', onResume);
    window.addEventListener('orientationchange', onRotate);
    window.addEventListener('scroll', settle, { passive: true });
    vv?.addEventListener('resize', settle);
    vv?.addEventListener('scroll', settle);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('pageshow', onResume);
      window.removeEventListener('orientationchange', onRotate);
      window.removeEventListener('scroll', settle);
      vv?.removeEventListener('resize', settle);
      vv?.removeEventListener('scroll', settle);
    };
  }, []);

  return { isKeyboardOpen };
}
