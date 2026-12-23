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

/** No phone keyboard is shorter than this, and the status bar and home indicator are both smaller. */
const MIN_KEYBOARD_HEIGHT = 120;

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
 * From the iPhone Home Screen the page starts below the opaque status bar, but iOS can report the
 * full screen as its height, in CSS units and in script, which pushes the tab bar off the bottom.
 * So the shell is never taller than the screen minus the status bar. This relies on
 * `apple-mobile-web-app-status-bar-style` staying "black" in index.html.
 *
 * After the keyboard closes iOS can also report the shrunken height for good: a drop that large at
 * the same width is ignored.
 */
const trackHomeScreenHeight = () => {
  const isPhone = Math.min(window.screen.width, window.screen.height) < 600;
  if (!isIosHomeScreen() || !isPhone) return () => {};

  const root = document.documentElement;
  let width = 0;
  let height = 0;
  const measure = () => {
    let next = Math.min(root.clientHeight, window.innerHeight);
    // The status bar is hidden in landscape
    if (root.clientWidth < next) {
      const screenHeight = Math.max(window.screen.width, window.screen.height);
      next = Math.min(next, screenHeight - (STATUS_BAR[screenHeight] ?? 62));
    }
    if (root.clientWidth === width && next < height - MIN_KEYBOARD_HEIGHT) return;
    width = root.clientWidth;
    height = next;
    document.body.style.height = `${height}px`;
  };

  measure();
  // The root element is as tall as the viewport, so this catches every change
  const observer = new ResizeObserver(measure);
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

    const onResume = () => {
      if (document.visibilityState === 'visible') settle();
    };

    const vv = window.visualViewport;
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('pageshow', onResume);
    window.addEventListener('scroll', settle, { passive: true });
    vv?.addEventListener('resize', settle);
    vv?.addEventListener('scroll', settle);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('pageshow', onResume);
      window.removeEventListener('scroll', settle);
      vv?.removeEventListener('resize', settle);
      vv?.removeEventListener('scroll', settle);
    };
  }, []);

  return { isKeyboardOpen };
}
