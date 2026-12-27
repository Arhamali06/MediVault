import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import CardHeader from './CardHeader';
import Alert from './ui/Alert';
import Button from './ui/Button';
import Icon from './ui/Icon';
import type { UseForm } from '../../hooks/useForm';
import { cx } from '../../utils/classNames';

export interface FormStep<T> {
  /** Short name under the step's circle. */
  label: string;
  /** Line under the card title while this step is open. */
  lead: string;
  /** Fields that must be right before the next step opens. */
  fields: Extract<keyof T, string>[];
  content: ReactNode;
}

interface SteppedFormProps<T extends object> {
  form: UseForm<T>;
  steps: FormStep<T>[];
  badge: ReactNode;
  title: string;
  submitLabel: string;
  submittingLabel: string;
}

const matches = (query: string) => window.matchMedia(query).matches;

/** One form in a single card, filled in step by step. All steps stay mounted, so nothing typed gets lost. */
export default function SteppedForm<T extends object>({ form, steps, badge, title, submitLabel, submittingLabel }: SteppedFormProps<T>) {
  const [step, setStep] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  /** Height of the step that is being left; null when no step change is going on. */
  const leftHeight = useRef<number | null>(null);
  const last = step === steps.length - 1;

  const open = (next: number) => {
    leftHeight.current = viewRef.current?.offsetHeight ?? 0;
    setStep(next);
  };

  useLayoutEffect(() => {
    const view = viewRef.current;
    const from = leftHeight.current;
    if (!view || from === null) return;
    leftHeight.current = null;
    const still = matches('(prefers-reduced-motion: reduce)');
    const to = view.offsetHeight;
    if (from !== to && !still) {
      view.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: 380, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' });
    }
    // With a mouse the first field is ready to type in. On touch screens that would open the keyboard.
    const pane = view.children[step];
    const field = matches('(pointer: fine)') ? pane.querySelector<HTMLElement>('[aria-invalid="true"]') ?? pane.querySelector<HTMLElement>('input, select') : null;
    (field ?? (pane as HTMLElement)).focus({ preventScroll: true });
    const root = rootRef.current;
    if (root && root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
  }, [step]);

  // What the service refuses can belong to an earlier step, such as a CNIC that is already registered.
  const refused = steps.findIndex((item) => item.fields.some((name) => form.serverErrors[name]));
  useEffect(() => {
    if (refused !== -1) open(refused);
  }, [form.serverErrors]);

  const handleSubmit = (e: FormEvent) => {
    if (!last) {
      e.preventDefault();
      if (form.checkFields(steps[step].fields)) open(step + 1);
      return;
    }
    // Normally every earlier step is right by now; if not, show the one that needs a change.
    const wrong = steps.findIndex((item) => item.fields.some((name) => form.errors[name]));
    if (wrong !== -1 && wrong !== step) open(wrong);
    void form.handleSubmit(e);
  };

  return (
    <div className="steps" ref={rootRef}>
      <CardHeader badge={badge} title={title} subtitle={steps[step].lead} />
      <ol className="steps__bar" aria-label="Progress">
        {steps.map((item, index) => (
          <li key={item.label} className={cx(index < step && 'is-done', index === step && 'is-current')} aria-current={index === step ? 'step' : undefined}>
            <button type="button" disabled={index >= step || form.submitting} onClick={() => open(index)} aria-label={index < step ? `Back to ${item.label}` : undefined}>
              <span className="steps__dot">{index < step ? <Icon name="check" size={16} /> : index + 1}</span>
              {item.label}
            </button>
          </li>
        ))}
      </ol>
      <form className="form" onSubmit={handleSubmit} noValidate ref={form.formRef}>
        {form.formError && <Alert tone="error">{form.formError}</Alert>}
        <div className="steps__view" ref={viewRef}>
          {steps.map((item, index) => (
            <div
              key={item.label} role="group" aria-label={`Step ${index + 1} of ${steps.length}: ${item.label}`} tabIndex={-1}
              className={cx('steps__pane', index < step && 'is-before', index > step && 'is-after')} inert={index !== step}
            >
              {item.content}
            </div>
          ))}
        </div>
        <div className="steps__actions">
          {step > 0 && (
            <Button type="button" className="mv-btn--lg mv-btn--ghost steps__back" withArrow={false} disabled={form.submitting} leading={<Icon name="arrowLeft" size={20} />} onClick={() => open(step - 1)}>
              Back
            </Button>
          )}
          <Button type="submit" className="mv-btn--lg" loading={form.submitting} loadingLabel={submittingLabel} leading={last && <Icon name="userPlus" size={22} />} withArrow={!last}>
            {last ? submitLabel : 'Continue'}
          </Button>
        </div>
      </form>
    </div>
  );
}
