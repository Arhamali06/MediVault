import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout';
import CardHeader from '../../components/auth/CardHeader';
import FeatureTrio from '../../components/auth/FeatureTrio';
import { LockLabel, MailLabel } from '../../components/auth/LabelBadges';
import Alert from '../../components/auth/ui/Alert';
import Button from '../../components/auth/ui/Button';
import Checkbox from '../../components/auth/ui/Checkbox';
import Icon from '../../components/auth/ui/Icon';
import PasswordField from '../../components/auth/ui/PasswordField';
import TextField from '../../components/auth/ui/TextField';
import { icons, illustrations } from '../../assets/auth';
import { useAuth } from '../../hooks/useAuth';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useForm } from '../../hooks/useForm';
import { AuthError } from '../../services/auth/authError';
import { AUTH_ROUTES, pathAfterLogin, type LoginRedirectState } from '../../routes/paths';
import type { LoginValues } from '../../types/auth';
import { validateLogin } from '../../utils/validation/authValidation';

const FEATURES = [
  { icon: <img src={icons.secure} alt="" />, label: 'Secure Access' },
  { icon: <img src={icons.healthcare} alt="" />, label: 'Manage Records' },
  { icon: <Icon name="people" size={28} />, label: 'Connect with Doctors' },
] as const;

export default function LoginPage() {
  useDocumentTitle('Sign In');
  const { login, getRememberedEmail } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const remembered = getRememberedEmail();
  const notice = (state as LoginRedirectState | null)?.notice;

  const form = useForm<LoginValues>({
    initialValues: { email: remembered, password: '', rememberMe: Boolean(remembered) },
    validate: validateLogin,
    onSubmit: async (values) => {
      try {
        const user = await login(values);
        navigate(pathAfterLogin(user.role, state) ?? AUTH_ROUTES.login, { replace: true });
      } catch (error) {
        if (!(error instanceof AuthError) || error.code !== 'CHANGES_REQUESTED') throw error;
        navigate(AUTH_ROUTES.doctorCorrection);
      }
    },
  });

  return (
    <AuthLayout
      title="Welcome Back" art={illustrations.hero} artWidth={540}
      lead="Access your health records and manage your medical journey."
    >
      <CardHeader large title="Sign In to MediVault" subtitle="Your health. Our priority." />
      <FeatureTrio items={FEATURES} />

      <form className="form form--stack" onSubmit={form.handleSubmit} noValidate ref={form.formRef}>
        {form.formError ? <Alert tone="error">{form.formError}</Alert> : notice && <Alert tone="error">{notice}</Alert>}

        <TextField
          {...form.field('email')} type="email" label={<MailLabel>Email Address</MailLabel>} aria-required="true"
          placeholder="Enter your email address" autoComplete="email" inputMode="email"
        />
        <PasswordField
          {...form.field('password')} label={<LockLabel>Password</LockLabel>} aria-required="true"
          placeholder="Enter your password" autoComplete="current-password"
        />

        <div className="form__row">
          <Checkbox {...form.checkbox('rememberMe')}>Remember Me</Checkbox>
          <Link to={AUTH_ROUTES.forgotPassword} className="link">Forgot Password?</Link>
        </div>

        <Button type="submit" className="mv-btn--lg" loading={form.submitting} loadingLabel="Signing in…">Sign In</Button>
      </form>

      <div className="divider"><span>or</span></div>
      <p className="mv-card__foot">Don’t have an account? <Link to={AUTH_ROUTES.signup} className="link">Sign Up</Link></p>
    </AuthLayout>
  );
}
