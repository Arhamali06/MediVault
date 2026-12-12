import type { InputHTMLAttributes, ReactNode } from 'react';

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  id: string;
  children: ReactNode;
  error?: string;
}

export default function Checkbox({ id, children, error, ...input }: CheckboxProps) {
  return (
    <div className="check">
      <label className="check__row" htmlFor={id}>
        <input
          id={id} type="checkbox" className="check__box" aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined} {...input}
        />
        <span>{children}</span>
      </label>
      {error && <p id={`${id}-error`} className="field__error">{error}</p>}
    </div>
  );
}
