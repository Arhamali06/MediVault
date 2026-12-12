import type { ButtonHTMLAttributes, ReactNode } from 'react';
import Icon from './Icon';
import { cx } from '../../../utils/classNames';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  loadingLabel?: string;
  leading?: ReactNode;
  withArrow?: boolean;
}

export default function Button({
  loading = false, loadingLabel = 'Please wait…', leading, withArrow = true, className, children, disabled, ...rest
}: ButtonProps) {
  return (
    <button className={cx('mv-btn', className)} disabled={disabled || loading} aria-busy={loading} {...rest}>
      {loading ? (
        <>
          <span className="mv-btn__spinner" aria-hidden="true" />
          {loadingLabel}
        </>
      ) : (
        <>
          {leading}
          {children}
          {withArrow && <Icon name="arrowRight" size={20} />}
        </>
      )}
    </button>
  );
}
