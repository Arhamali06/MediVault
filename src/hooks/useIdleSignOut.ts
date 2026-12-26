import { useEffect } from 'react';
import { useAuth } from './useAuth';

export const IDLE_MINUTES = 30;

/** Signs out after a while without any input, when switched on in Settings. */
export function useIdleSignOut(enabled: boolean) {
  const { logout } = useAuth();
  useEffect(() => {
    if (!enabled) return;
    let last = Date.now();
    const onInput = () => {
      last = Date.now();
    };
    const events = ['pointerdown', 'pointermove', 'keydown', 'scroll'];
    events.forEach((name) => window.addEventListener(name, onInput, { passive: true }));
    // Compares clock times, so it also works after the computer was asleep.
    const timer = window.setInterval(() => {
      if (Date.now() - last > IDLE_MINUTES * 60000) void logout();
    }, 15000);
    return () => {
      events.forEach((name) => window.removeEventListener(name, onInput));
      window.clearInterval(timer);
    };
  }, [enabled, logout]);
}
