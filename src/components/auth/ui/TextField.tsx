import type { InputHTMLAttributes, ReactNode } from 'react';
import FieldShell from './FieldShell';
import Icon, { type IconName } from './Icon';
import { cx } from '../../../utils/classNames';

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: ReactNode;
  icon?: IconName;
  error?: string;
  trailing?: ReactNode;
}

export default function TextField({ id, label, icon, error, trailing, required, className, ...input }: TextFieldProps) {
  return (
    <FieldShell id={id} label={label} required={required} error={error} className={className}>
      <div className={cx('field__control', error && 'is-invalid', Boolean(trailing) && 'has-trailing', !icon && 'no-icon')}>
        {icon && <Icon name={icon} size={20} className="field__icon" />}
        <input
          id={id} className="field__input" aria-required={required} aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined} {...input}
        />
        {trailing}
      </div>
    </FieldShell>
  );
}
