import { useState } from 'react';
import TextField, { type TextFieldProps } from './TextField';
import Icon from './Icon';

type PasswordFieldProps = Omit<TextFieldProps, 'type' | 'trailing'>;

/** Password input with a show/hide toggle. */
export default function PasswordField(props: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button" className="field__toggle" onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible}
        >
          <Icon name={visible ? 'eye' : 'eyeOff'} size={22} />
        </button>
      }
    />
  );
}
