import { createPortal } from 'react-dom';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { Icon } from '../icons/Icon';
import { pageRect, pageZoom } from '../../../utils/pageZoom';
import './Dropdown.css';

export interface DropdownOption {
  label: string;
  value: string;
}

interface DropdownProps {
  ariaLabel: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  className?: string;
  leading?: ReactNode;
}

interface MenuPosition {
  left: number;
  top: number;
  minWidth: number;
  maxWidth: number;
  maxHeight: number;
  placement: 'top' | 'bottom';
  boundary: { left: number; right: number; top: number; bottom: number };
  font: string;
}

const CLOSE_ANIMATION_MS = 140;
const DROPDOWN_OPEN_EVENT = 'medivault:dropdown-open';

export function Dropdown({
  ariaLabel,
  value,
  options,
  onChange,
  className = '',
  leading,
}: DropdownProps) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);
  const [menuState, setMenuState] = useState<'closed' | 'opening' | 'closing'>('closed');
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(
      0,
      options.findIndex((option) => option.value === value),
    ),
  );
  const [position, setPosition] = useState<MenuPosition | null>(null);
  const selectedOption = options.find((option) => option.value === value);
  const menuId = `dropdown-menu-${id}`;
  const optionId = (index: number) => `dropdown-option-${id}-${index}`;
  const isExpanded = menuState === 'opening';
  const isRendered = menuState !== 'closed';

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = pageRect(trigger);
    const screenWidth = window.innerWidth / pageZoom();
    const screenHeight = window.innerHeight / pageZoom();
    const card = trigger.closest<HTMLElement>('.card, .modal');
    const cardRect = card && pageRect(card);
    const boundary = {
      left: Math.max(12, cardRect ? cardRect.left + 1 : 12),
      right: Math.min(screenWidth - 12, cardRect ? cardRect.right - 1 : screenWidth - 12),
      top: Math.max(12, cardRect ? cardRect.top + 1 : 12),
      bottom: Math.min(screenHeight - 12, cardRect ? cardRect.bottom - 1 : screenHeight - 12),
    };
    const desiredHeight = Math.min(280, Math.max(44, options.length * 42 + 14));
    const below = Math.max(0, Math.min(screenHeight - rect.bottom, boundary.bottom - rect.bottom));
    const above = Math.max(0, Math.min(rect.top, rect.top - boundary.top));
    const placement = below < desiredHeight && above > below ? 'top' : 'bottom';
    const availableHeight = placement === 'top' ? above - 6 : below - 6;
    const left = Math.max(boundary.left, rect.left);
    const maxWidth = Math.max(0, boundary.right - left);
    const minWidth = Math.min(rect.width, maxWidth);
    setPosition({
      left,
      top: placement === 'top' ? rect.top - 6 : rect.bottom + 6,
      minWidth,
      maxWidth,
      maxHeight: Math.max(0, Math.min(desiredHeight, availableHeight)),
      placement,
      boundary,
      font: window.getComputedStyle(trigger).font,
    });
  }, [options.length]);

  const closeMenu = useCallback(
    (restoreFocus = false, immediate = false) => {
      if (menuState === 'closed') return;
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
      if (immediate) {
        setMenuState('closed');
        setPosition(null);
        closeTimer.current = null;
        if (restoreFocus) triggerRef.current?.focus();
        return;
      }
      setMenuState('closing');
      closeTimer.current = window.setTimeout(() => {
        setMenuState('closed');
        setPosition(null);
        closeTimer.current = null;
      }, CLOSE_ANIMATION_MS);
      if (restoreFocus) triggerRef.current?.focus();
    },
    [menuState],
  );

  const openMenu = useCallback(() => {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
    window.dispatchEvent(new CustomEvent(DROPDOWN_OPEN_EVENT, { detail: id }));
    setActiveIndex(
      Math.max(
        0,
        options.findIndex((option) => option.value === value),
      ),
    );
    updatePosition();
    setMenuState('opening');
  }, [id, options, updatePosition, value]);

  useEffect(
    () => () => {
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!isRendered) return;
    const onOtherDropdownOpen = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== id) closeMenu(false, true);
    };
    const onOutsidePointer = (event: PointerEvent) => {
      const target = event.target;
      if (
        target instanceof Node &&
        !triggerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        closeMenu();
      }
    };
    const reposition = () => updatePosition();
    window.addEventListener(DROPDOWN_OPEN_EVENT, onOtherDropdownOpen);
    document.addEventListener('pointerdown', onOutsidePointer);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      document.removeEventListener('pointerdown', onOutsidePointer);
      window.removeEventListener(DROPDOWN_OPEN_EVENT, onOtherDropdownOpen);
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [closeMenu, id, isRendered, updatePosition]);

  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!isRendered || !position || !menu) return;
    const menuRect = pageRect(menu);
    const left = Math.max(
      position.boundary.left,
      Math.min(menuRect.left, position.boundary.right - menuRect.width),
    );
    if (Math.abs(left - position.left) > 1) {
      setPosition((current) => (current ? { ...current, left } : current));
    }
  }, [isRendered, position]);

  const chooseOption = (option: DropdownOption) => {
    onChange(option.value);
    closeMenu(true);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!options.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isExpanded) {
        openMenu();
        return;
      }
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((index) => (index + direction + options.length) % options.length);
    } else if (event.key === 'Home' && isExpanded) {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End' && isExpanded) {
      event.preventDefault();
      setActiveIndex(options.length - 1);
    } else if ((event.key === 'Enter' || event.key === ' ') && isExpanded) {
      event.preventDefault();
      const option = options[activeIndex];
      if (option) chooseOption(option);
    } else if (event.key === 'Escape' && isExpanded) {
      event.preventDefault();
      closeMenu(true);
    } else if (event.key === 'Tab' && isExpanded) {
      closeMenu();
    } else if (
      event.key.length === 1 &&
      event.key.trim() &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      const start = isExpanded ? activeIndex + 1 : 0;
      const typed = event.key.toLocaleLowerCase();
      const next = [...options.slice(start), ...options.slice(0, start)].findIndex((option) =>
        option.label.toLocaleLowerCase().startsWith(typed),
      );
      if (next >= 0) {
        const index = (start + next) % options.length;
        if (isExpanded) setActiveIndex(index);
        else chooseOption(options[index]);
      }
    }
  };

  return (
    <div className={`dropdown ${className}`.trim()}>
      {leading && (
        <span className="dropdown-leading" aria-hidden="true">
          {leading}
        </span>
      )}
      <button
        ref={triggerRef}
        type="button"
        disabled={!options.length}
        className="dropdown-trigger"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isExpanded}
        aria-controls={menuId}
        aria-activedescendant={isExpanded ? optionId(activeIndex) : undefined}
        onClick={() => (isExpanded ? closeMenu() : openMenu())}
        onKeyDown={onKeyDown}
      >
        <span className="dropdown-value">{selectedOption?.label ?? value}</span>
        <Icon name="down" />
      </button>
      {isRendered &&
        position &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            className={`dropdown-menu ${menuState}`}
            data-placement={position.placement}
            role="listbox"
            aria-label={ariaLabel}
            style={{
              left: position.left,
              top: position.top,
              minWidth: position.minWidth,
              maxWidth: position.maxWidth,
              maxHeight: position.maxHeight,
              font: position.font,
            }}
          >
            {options.map((option, index) => (
              <div
                id={optionId(index)}
                key={option.value}
                className={[
                  'dropdown-option',
                  option.value === value ? 'selected' : '',
                  index === activeIndex && isExpanded ? 'active' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                role="option"
                aria-selected={option.value === value}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={(event) => {
                  event.stopPropagation();
                  chooseOption(option);
                }}
              >
                <span>{option.label}</span>
                {option.value === value && <Icon name="okc" />}
              </div>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}
