import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../patient/icons/Icon';
import type { IconName } from '../../patient/icons/iconNames';
import { pageRect, pageZoom } from '../../../utils/pageZoom';

export interface MenuItem {
  label: string;
  icon: IconName;
  danger?: boolean;
  onSelect: () => void;
}

const ITEM_HEIGHT = 42;
/** Space the widest menu needs, with its margin. */
const MENU_ROOM = 240;

/** The "⋮" button. Its menu is drawn in <body> so cards and scrolling tables cannot cut it off. */
export function ActionMenu({ label, items }: { label: string; items: MenuItem[] }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ top: number; right: number } | null>(null);
  const open = place !== null;

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
    const close = () => setPlace(null);
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!menu.current?.contains(target) && !trigger.current?.contains(target)) close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  const toggle = () => {
    if (open || !trigger.current) {
      setPlace(null);
      return;
    }
    const rect = pageRect(trigger.current);
    const height = items.length * ITEM_HEIGHT + 14;
    const below = rect.bottom + 6;
    const width = document.documentElement.clientWidth / pageZoom();
    setPlace({
      top:
        below + height > window.innerHeight / pageZoom()
          ? Math.max(8, rect.top - height - 6)
          : below,
      // Lines up with the button, but never runs off either side of a phone.
      right: Math.max(8, Math.min(width - rect.right, width - MENU_ROOM)),
    });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault();
      setPlace(null);
      trigger.current?.focus();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const buttons = Array.from(menu.current?.querySelectorAll('button') ?? []);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    buttons[(current + step + buttons.length) % buttons.length]?.focus();
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="d-more"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        <Icon name="more" />
      </button>
      {place &&
        createPortal(
          <div ref={menu} className="d-menu" role="menu" style={place} onKeyDown={onKeyDown}>
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                className={item.danger ? 'danger-text' : undefined}
                onClick={() => {
                  setPlace(null);
                  trigger.current?.focus();
                  item.onSelect();
                }}
              >
                <Icon name={item.icon} />
                {item.label}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
