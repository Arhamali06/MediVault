import type { ReactNode } from 'react';
import { cx } from '../../../utils/classNames';

interface FieldShellProps {
  id: string;
  label: ReactNode;
  required?: boolean;
  error?: string;
  className?: string;
  children: ReactNode;
}

/** Label + control + error message. Shared by every input type. */
export default function FieldShell({ id, label, required, error, className, children }: FieldShellProps) {
  return (
    <div className={cx('field', className)}>
      <label htmlFor={id} className="field__label">
        {label}
        {required && <span className="field__req" aria-hidden="true">*</span>}
      </label>
      {children}
      {error && <p id={`${id}-error`} className="field__error">{error}</p>}
    </div>
  );
}
