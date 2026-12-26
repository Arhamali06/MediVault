import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AuthError } from '../services/auth';
import * as rule from '../utils/validation/rules';
import { useAuth } from './useAuth';

const EMPTY = { current: '', next: '', confirm: '' };
export type PasswordField = keyof typeof EMPTY;

/** The "change password" form of all three dashboards. */
export function usePasswordChange(onChanged: () => void) {
  const { changePassword } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  const set = (field: PasswordField, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError('');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const problem =
      (form.current ? undefined : 'Enter your current password') ??
      rule.password(form.next) ??
      (form.next === form.current
        ? 'The new password must be different from the current one'
        : undefined) ??
      rule.confirmPassword(form.next, form.confirm);
    setError(problem ?? '');
    if (problem) return;
    setSaving(true);
    try {
      await changePassword(form.current, form.next);
      if (!open.current) return;
      setForm(EMPTY);
      onChanged();
    } catch (reason) {
      if (!open.current) return;
      setError(
        reason instanceof AuthError
          ? reason.message
          : 'The password could not be changed. Try again.',
      );
    } finally {
      if (open.current) setSaving(false);
    }
  };

  return { form, set, error, saving, submit };
}
