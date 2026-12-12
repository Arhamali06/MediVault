import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout';
import Alert from '../../components/auth/ui/Alert';
import Button from '../../components/auth/ui/Button';
import Icon, { type IconName } from '../../components/auth/ui/Icon';
import { illustrations } from '../../assets/auth';
import { useAuth } from '../../hooks/useAuth';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AUTH_ROUTES } from '../../routes/paths';
import type { AccountStatus, DoctorPendingState } from '../../types/auth';

const STEPS: ReadonlyArray<{ icon: IconName; title: string; text: string; state: 'done' | 'current' | 'next' }> = [
  { icon: 'check', title: 'Application submitted', text: 'We received your details.', state: 'done' },
  { icon: 'clock', title: 'Credentials under review', text: 'Our team is verifying your license and qualifications.', state: 'current' },
  { icon: 'doctor', title: 'Dashboard access', text: 'You’ll be able to sign in once you’re approved.', state: 'next' },
];

export default function DoctorPendingPage() {
  useDocumentTitle('Verification Pending');
  const { getDoctorVerificationStatus } = useAuth();
  const navigate = useNavigate();
  const state = (useLocation().state ?? null) as DoctorPendingState | null;
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<AccountStatus | null>(null);

  const checkStatus = async () => {
    setChecking(true);
    setStatus(null);
    try {
      setStatus(await getDoctorVerificationStatus(state?.email ?? ''));
    } finally {
      setChecking(false);
    }
  };

  return (
    <AuthLayout
      title="Verification" accent="In Progress" art={illustrations.doctor} artWidth={440}
      lead="Thank you for registering. We’re reviewing your professional credentials."
    >
      <header className="mv-card__head">
        <span className="mv-card__badge"><Icon name="clock" size={36} /></span>
        <h2 className="mv-card__title">Your account is awaiting approval</h2>
        <p className="mv-card__subtitle">
          {state?.email ? <>We’ll notify <strong>{state.email}</strong> once your credentials are verified.</> : 'We’ll notify you once verified.'}
        </p>
        <span className="rule rule--center" aria-hidden="true" />
      </header>

      <ol className="steps">
        {STEPS.map((s) => (
          <li key={s.title} className={`steps__item is-${s.state}`}>
            <span className="steps__icon"><Icon name={s.icon} size={20} /></span>
            <span><strong>{s.title}</strong>{s.text}</span>
          </li>
        ))}
      </ol>

      {state?.notice && <Alert tone="info">{state.notice}</Alert>}
      {status === 'pending' && <Alert tone="info">Your application is still under review. Please check back later.</Alert>}
      {status === 'active' && <Alert tone="success">Your account has been approved. You can now sign in.</Alert>}

      <div className="status__actions">
        <Button type="button" className="mv-btn--lg" loading={checking} loadingLabel="Checking…" onClick={checkStatus}>
          Check approval status
        </Button>
        <Button type="button" className="mv-btn--ghost" withArrow={false} leading={<Icon name="arrowLeft" size={20} />} onClick={() => navigate(AUTH_ROUTES.login, { replace: true })}>
          Back to Login
        </Button>
      </div>
    </AuthLayout>
  );
}
