import { useLayoutEffect, useRef } from 'react';

const DURATION = 900;

/** A number that counts to its value when it appears or changes. */
export function CountUp({ value }: { value: number }) {
  const node = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);

  useLayoutEffect(() => {
    const from = shown.current;
    const show = (next: number) => {
      shown.current = next;
      if (node.current) node.current.textContent = next.toLocaleString();
    };
    // A page in the background gets no frames, so it shows the final number at once.
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (from === value || still || document.hidden) {
      show(value);
      return;
    }
    show(from);
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const part = Math.min(1, Math.max(0, now - start) / DURATION);
      show(Math.round(from + (value - from) * (1 - (1 - part) ** 3)));
      if (part < 1) frame = requestAnimationFrame(step);
    });
    const finish = window.setTimeout(() => show(value), DURATION + 200);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(finish);
    };
  }, [value]);

  return <span className="count" ref={node} />;
}
