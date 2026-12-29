import { useEffect, useRef } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

/**
 * Unified Android hardware back button + Browser history/gesture back hook.
 * Your handler returns `true` when it consumed the back press (e.g., closed a modal,
 * exited a room, or moved back to the Home tab), or `false` if the app should exit.
 */
// Back closes the thing opened last: it presses that screen's own back or close button
function closeTop() {
  const found = Array.from(document.querySelectorAll<HTMLElement>('[data-back], [aria-label="Back"], [aria-label="Close"]'))
    .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  found[found.length - 1]?.click();
  return found.length > 0;
}

export function useBackButton(handler: () => boolean) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    // Keep a guard entry on web history so Android swipe-back / browser back triggers popstate
    if (typeof window !== 'undefined' && window.history.state?.duovibeGuard !== true) {
      window.history.pushState({ duovibeGuard: true }, '', window.location.href);
    }

    const onPopState = () => {
      const consumed = closeTop() || handlerRef.current();
      if (consumed) {
        window.history.pushState({ duovibeGuard: true }, '', window.location.href);
      }
    };

    window.addEventListener('popstate', onPopState);

    let removeCapListener: (() => void) | undefined;
    if (Capacitor.isNativePlatform()) {
      CapApp.addListener('backButton', () => {
        const consumed = closeTop() || handlerRef.current();
        if (!consumed) {
          CapApp.exitApp();
        }
      }).then((listener) => {
        removeCapListener = () => listener.remove();
      });
    }

    return () => {
      window.removeEventListener('popstate', onPopState);
      removeCapListener?.();
    };
  }, []);
}
