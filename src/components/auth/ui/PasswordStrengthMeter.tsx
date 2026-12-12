import { getPasswordStrength } from '../../../utils/passwordStrength';

/** Renders two grid cells: the four-segment bar and the strength label. */
export default function PasswordStrengthMeter({ password }: { password: string }) {
  const { score, label } = getPasswordStrength(password);
  return (
    <>
      <div className="meter" data-score={score} aria-hidden="true">
        {[1, 2, 3, 4].map((n) => <span key={n} className={n <= score ? 'is-on' : undefined} />)}
      </div>
      <p className="meter__label" aria-live="polite">
        {label && <>Password strength: <strong>{label}</strong></>}
      </p>
    </>
  );
}
