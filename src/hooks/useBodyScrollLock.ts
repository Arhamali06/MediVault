import { useEffect } from 'react';
import { pageZoom } from '../utils/pageZoom';

let activeLocks = 0;
let previous = { overflow: '', paddingRight: '' };

/** Locks page scrolling while mounted. Reference-counted so stacked dialogs cannot unlock each other. */
export function useBodyScrollLock() {
  useEffect(() => {
    const { body, documentElement } = document;
    if (activeLocks === 0) {
      previous = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
      const scrollbar = (window.innerWidth - documentElement.clientWidth) / pageZoom();
      body.style.overflow = 'hidden';
      if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    }
    activeLocks += 1;
    return () => {
      activeLocks -= 1;
      if (activeLocks === 0) {
        body.style.overflow = previous.overflow;
        body.style.paddingRight = previous.paddingRight;
      }
    };
  }, []);
}
