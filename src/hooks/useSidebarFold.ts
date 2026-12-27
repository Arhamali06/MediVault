import { useLayoutEffect, useRef } from 'react';

/**
 * Moves the page along when the sidebar folds. styles/sidebar.css animates the sidebar itself.
 *
 * The page takes its new width at once and then only slides to its place: changing its width on
 * every frame redraws the whole page each time and stutters. All parts wait until that one big
 * redraw is on the screen, so that it cannot swallow the start of the movement.
 */
export function useSidebarFold(collapsed: boolean) {
  const mainRef = useRef<HTMLElement>(null);
  const previous = useRef(collapsed);
  const slide = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    if (previous.current === collapsed) return;
    previous.current = collapsed;
    const main = mainRef.current;
    const side = main?.parentElement?.querySelector('.side');
    if (!main || !side) return;
    slide.current?.cancel();

    // No width transition: the sidebar is a drawer here, or the visitor prefers less motion.
    const parts = side.getAnimations({ subtree: true });
    const width = parts.find(
      (part) => part instanceof CSSTransition && part.transitionProperty === 'width',
    )?.effect;
    if (!(width instanceof KeyframeEffect) || width.target !== side) return;

    // Same distance, time and curve as the sidebar, also when it was clicked again halfway.
    const [from, to] = width.getKeyframes().map((frame) => parseFloat(String(frame.width)));
    const { duration, easing } = width.getTiming();
    slide.current = main.animate(
      [{ transform: `translateX(${from - to}px)` }, { transform: 'none' }],
      { duration, easing },
    );

    const all = [...parts, slide.current];
    all.forEach((part) => part.pause());
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => all.forEach((part) => part.play()));
    });
    return () => cancelAnimationFrame(frame);
  }, [collapsed]);

  return mainRef;
}
