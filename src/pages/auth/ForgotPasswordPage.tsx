import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout';
import CardHeader from '../../components/auth/CardHeader';
import StatusPanel from '../../components/auth/StatusPanel';
import Alert from '../../components/auth/ui/Alert';
import Button from '../../components/auth/ui/Button';
import Icon from '../../components/auth/ui/Icon';
import TextField from '../../components/auth/ui/TextField';
import { illustrations } from '../../assets/auth';
import { useAuth } from '../../hooks/useAuth';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useForm } from '../../hooks/useForm';
import { AUTH_ROUTES } from '../../routes/paths';
import type { ForgotPasswordValues, PasswordResetResult } from '../../types/auth';
import { validateForgotPassword } from '../../utils/validation/authValidation';

interface SentState extends PasswordResetResult { email: string }

export default function ForgotPasswordPage() {
  useDocumentTitle('Forgot Password');
  const { requestPasswordReset } = useAuth();
  const navigate = useNavigate();
  const [sent, setSent] = useState<SentState | null>(null);
  const [resending, setResending] = useState(false);

  const form = useForm<ForgotPasswordValues>({
    initialValues: { email: '' },
    validate: validateForgotPassword,
    onSubmit: async ({ email }) => {
      const result = await requestPasswordReset(email);
      setSent({ ...result, email: email.trim() });
    },
  });

  const resend = async () => {
    if (!sent) return;
    setResending(true);
    try {
      await requestPasswordReset(sent.email);
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      showBack title="Forgot Your" accent="Password?" art={illustrations.hero}
      lead="No problem. Enter your email and we’ll send you a link to reset it."
    >
      {sent ? (
        <StatusPanel
          icon="mail" title={sent.emailSent ? 'Check your inbox' : 'Request received'}
          actions={
            <>
              <Button type="button" onClick={() => navigate(AUTH_ROUTES.login)} withArrow={false} leading={<Icon name="arrowLeft" size={20} />}>
                Back to Login
              </Button>
              {sent.emailSent && (
                <Button type="button" className="mv-btn--ghost" withArrow={false} loading={resending} loadingLabel="Sending…" onClick={resend}>
                  Resend email
                </Button>
              )}
            </>
          }
        >
          {sent.emailSent ? (
            <>
              If an account exists for <strong>{sent.email}</strong>, you’ll receive password reset instructions shortly.
              Don’t see it? Check your spam folder.
            </>
          ) : (
            sent.message
          )}
        </StatusPanel>
      ) : (
        <>
          <CardHeader large title="Reset your password" subtitle="We’ll email you a secure reset link." />
          <form className="form form--stack" onSubmit={form.handleSubmit} noValidate ref={form.formRef}>
            {form.formError && <Alert tone="error">{form.formError}</Alert>}
            <TextField
              {...form.field('email')} type="email" label="Email Address" icon="mail" required
              placeholder="Enter your email address" autoComplete="email" inputMode="email"
            />
            <Button type="submit" className="mv-btn--lg" loading={form.submitting} loadingLabel="Sending link…">Send Reset Link</Button>
          </form>
          <div className="divider"><span>or</span></div>
          <p className="mv-card__foot"><Link to={AUTH_ROUTES.login} className="link">Back to Sign In</Link></p>
        </>
      )}
    </AuthLayout>
  );
}
