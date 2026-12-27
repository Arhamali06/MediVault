import { useCallback, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { FormErrors } from '../types/auth';
import { AuthError } from '../services/auth/authError';

interface UseFormOptions<T> {
  initialValues: T;
  /** Pure function: values in, error messages out. Must be defined outside the component. */
  validate: (values: T) => FormErrors<T>;
  onSubmit: (values: T) => Promise<void>;
}

type Name<T> = Extract<keyof T, string>;

export type UseForm<T extends object> = ReturnType<typeof useForm<T>>;

/**
 * Small form state manager: live validation (shown after blur or a submit attempt),
 * server/field errors from AuthError, loading state and focus on the first invalid field.
 */
export function useForm<T extends object>({ initialValues, validate, onSubmit }: UseFormOptions<T>) {
  const [values, setValues] = useState<T>(initialValues);
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const [serverErrors, setServerErrors] = useState<FormErrors<T>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const errors = useMemo(() => validate(values), [validate, values]);

  const errorFor = (name: Name<T>): string | undefined =>
    touched[name] || submitted ? errors[name] ?? serverErrors[name] : serverErrors[name];

  const setValue = useCallback((name: Name<T>, value: string | boolean | File | null) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setServerErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
    setFormError(null);
  }, []);

  const markTouched = (name: Name<T>) => setTouched((prev) => ({ ...prev, [name]: true }));

  /** Props for TextField / SelectField / PasswordField. */
  const field = (name: Name<T>) => ({
    id: name,
    name,
    value: String(values[name] ?? ''),
    error: errorFor(name),
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setValue(name, e.target.value),
    onBlur: () => markTouched(name),
  });

  /** Props for Checkbox. */
  const checkbox = (name: Name<T>) => ({
    id: name,
    name,
    checked: Boolean(values[name]),
    error: errorFor(name),
    onChange: (e: ChangeEvent<HTMLInputElement>) => setValue(name, e.target.checked),
  });

  /** Props for FileField. A file is checked as soon as it is chosen. */
  const file = (name: Name<T>) => ({
    id: name,
    file: values[name] as File | null,
    error: errorFor(name),
    onPick: (value: File | null) => {
      setValue(name, value);
      if (value) markTouched(name);
    },
  });

  const focusFirstError = () =>
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>(':not([inert] *)[aria-invalid="true"]')?.focus());

  /** Checks only these fields, for forms in steps. Shows their errors and tells whether all are right. */
  const checkFields = (names: Name<T>[]): boolean => {
    names.forEach(markTouched);
    if (names.every((name) => !errors[name])) return true;
    focusFirstError();
    return false;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitted(true);
    setFormError(null);
    if (Object.keys(errors).length > 0) {
      focusFirstError();
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (err) {
      if (err instanceof AuthError) {
        setServerErrors(err.fieldErrors as FormErrors<T>);
        setFormError(Object.keys(err.fieldErrors).length ? null : err.message);
      } else {
        setFormError('Something went wrong. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return { values, errors, serverErrors, field, checkbox, file, checkFields, handleSubmit, submitting, formError, formRef, setValue };
}
