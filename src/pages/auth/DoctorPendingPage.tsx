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
import type { DoctorApprovalStatus, DoctorPendingState } from '../../types/auth';

type Step = { icon: IconName; title: string; text: string; state: 'done' | 'current' | 'next' };

const SUBMITTED: Step = { icon: 'check', title: 'Application submitted', text: 'We received your details.', state: 'done' };

const stepsFor = (status: DoctorApprovalStatus | null): Step[] => {
  if (status === 'active') {
    return [
      SUBMITTED,
      { icon: 'check', title: 'Credentials verified', text: 'The administrator approved your application.', state: 'done' },
      { icon: 'doctor', title: 'Dashboard access', text: 'You can sign in now.', state: 'current' },
    ];
  }
  if (status === 'changes') {
    return [
      SUBMITTED,
      { icon: 'alert', title: 'New documents needed', text: 'Sign in to see what the administrator needs from you.', state: 'current' },
      { icon: 'doctor', title: 'Dashboard access', text: 'You’ll be able to sign in once you’re approved.', state: 'next' },
    ];
  }
  if (status === 'rejected') {
    return [SUBMITTED, { icon: 'alert', title: 'Application not approved', text: 'Sign in to see the reason given by the administrator.', state: 'current' }];
  }
  return [
    SUBMITTED,
    { icon: 'clock', title: 'Credentials under review', text: 'Our team is checking your documents, license and qualifications.', state: 'current' },
    { icon: 'doctor', title: 'Dashboard access', text: 'You’ll be able to sign in once you’re approved.', state: 'next' },
  ];
};

const TITLES: Partial<Record<DoctorApprovalStatus, string>> = {
  active: 'Your account has been approved',
  rejected: 'Your application was not approved',
  changes: 'The administrator needs new documents',
};

export default function DoctorPendingPage() {
  useDocumentTitle('Verification Pending');
  const { getDoctorVerificationStatus } = useAuth();
  const navigate = useNavigate();
  const state = (useLocation().state ?? null) as DoctorPendingState | null;
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<DoctorApprovalStatus | null>(null);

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
      title="Verification" accent={status === 'active' ? 'Complete' : status === 'rejected' ? 'Result' : 'In Progress'} art={illustrations.doctor} artWidth={440}
      lead="Thank you for registering with MediVault as a doctor."
    >
      <header className="mv-card__head">
        <span className="mv-card__badge"><Icon name={status === 'active' ? 'check' : status === 'rejected' || status === 'changes' ? 'alert' : 'clock'} size={36} /></span>
        <h2 className="mv-card__title">{(status && TITLES[status]) ?? 'Your account is awaiting approval'}</h2>
        <p className="mv-card__subtitle">
          {state?.email ? <>Application of <strong>{state.email}</strong></> : 'Sign in with your email and password to see the state of your application.'}
        </p>
        <span className="rule rule--center" aria-hidden="true" />
      </header>

      <ol className="track">
        {stepsFor(status).map((s) => (
          <li key={s.title} className={`track__item is-${s.state}`}>
            <span className="track__icon"><Icon name={s.icon} size={20} /></span>
            <span><strong>{s.title}</strong>{s.text}</span>
          </li>
        ))}
      </ol>

      {state?.notice && !status && <Alert tone="info">{state.notice}</Alert>}
      {status === 'pending' && <Alert tone="info">Your application is still under review. Please check back later.</Alert>}
      {status === 'active' && <Alert tone="success">Your account has been approved. You can now sign in.</Alert>}
      {status === 'unknown' && <Alert tone="error">No application was found for this email in this browser.</Alert>}

      <div className="status__actions">
        {state?.email && status !== 'active' && status !== 'changes' && (
          <Button type="button" className="mv-btn--lg" loading={checking} loadingLabel="Checking…" onClick={checkStatus}>
            Check approval status
          </Button>
        )}
        <Button type="button" className="mv-btn--ghost" withArrow={false} leading={<Icon name="arrowLeft" size={20} />} onClick={() => navigate(AUTH_ROUTES.login, { replace: true })}>
          {status === 'changes' ? 'Sign in to send documents' : 'Back to Login'}
        </Button>
      </div>
    </AuthLayout>
  );
}
