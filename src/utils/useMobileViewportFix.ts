import { useEffect, useLayoutEffect, useState } from 'react';

const NON_TEXT_INPUTS = ['button', 'checkbox', 'color', 'file', 'image', 'radio', 'range', 'reset', 'submit'];

/** Does focusing this element bring up the on-screen keyboard? */
const isTextField = (el: EventTarget | null): boolean => {
  if (el instanceof HTMLInputElement) return !NON_TEXT_INPUTS.includes(el.type);
  return el instanceof HTMLTextAreaElement || (el instanceof HTMLElement && el.isContentEditable);
};

/**
 * iOS slides the whole document up to reveal a focused field and, in Home Screen mode, does not
 * always slide it back. Only the content area inside the app shell scrolls (see `.app-scroll`), so
 * the document's own resting position is always 0 and can be restored without losing the user's place.
 */
const restoreDocumentPosition = () => {
  const vv = window.visualViewport;
  // Leave a pinch-zoomed page alone: panning around it is intentional
  if (vv && Math.abs(vv.scale - 1) > 0.01) return;
  if (window.scrollY !== 0 || (vv && vv.offsetTop > 0)) {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }
};

/** No phone keyboard is shorter than this, and the status bar and home indicator are both smaller. */
const MIN_KEYBOARD_HEIGHT = 120;

/**
 * From the iPhone Home Screen, CSS viewport units can include the status bar at launch, which pushes
 * the tab bar down, so the shell uses the measured height instead. After the keyboard closes iOS can
 * also report the shrunken height for good: a drop that large at the same width is ignored.
 */
const trackHomeScreenHeight = () => {
  const isIosHomeScreen = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const isPhone = Math.min(window.screen.width, window.screen.height) < 600;
  if (!isIosHomeScreen || !isPhone) return () => {};

  const root = document.documentElement;
  let width = 0;
  let height = 0;
  const measure = () => {
    const next = root.clientHeight;
    if (root.clientWidth === width && next < height - MIN_KEYBOARD_HEIGHT) return;
    width = root.clientWidth;
    height = next;
    document.body.style.height = `${height}px`;
  };

  measure();
  // The root element is always as tall as the viewport, so this catches every change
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

    const onFocusIn = (e: FocusEvent) => {
      if (!isTextField(e.target)) return;
      window.clearTimeout(timer);
      setIsKeyboardOpen(true);
    };

    // Wait a moment, so moving from one field to the next does not count as closing
    const onFocusOut = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, 120);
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
