import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout';
import CardHeader from '../../components/auth/CardHeader';
import LegalLink from '../../components/auth/LegalLink';
import Alert from '../../components/auth/ui/Alert';
import Button from '../../components/auth/ui/Button';
import Checkbox from '../../components/auth/ui/Checkbox';
import Icon from '../../components/auth/ui/Icon';
import PasswordField from '../../components/auth/ui/PasswordField';
import PasswordStrengthMeter from '../../components/auth/ui/PasswordStrengthMeter';
import SelectField from '../../components/auth/ui/SelectField';
import TextField from '../../components/auth/ui/TextField';
import { illustrations } from '../../assets/auth';
import { EXPERIENCE_RANGES, SPECIALIZATIONS } from '../../config/formOptions';
import { useAuth } from '../../hooks/useAuth';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useForm } from '../../hooks/useForm';
import { AUTH_ROUTES } from '../../routes/paths';
import type { DoctorPendingState, DoctorValues } from '../../types/auth';
import { validateDoctor } from '../../utils/validation/authValidation';

const INITIAL: DoctorValues = {
  fullName: '', email: '', phone: '', specialization: '', licenseNumber: '', qualifications: '',
  experience: '', hospital: '', password: '', confirmPassword: '', acceptTerms: false,
};

export default function DoctorRegistrationPage() {
  useDocumentTitle('Doctor Registration');
  const { registerDoctor } = useAuth();
  const navigate = useNavigate();

  const form = useForm<DoctorValues>({
    initialValues: INITIAL,
    validate: validateDoctor,
    onSubmit: async (values) => {
      const result = await registerDoctor(values);
      const state: DoctorPendingState = { email: result.email, notice: result.message };
      navigate(AUTH_ROUTES.doctorPending, { replace: true, state });
    },
  });

  return (
    <AuthLayout
      wide showBack title="Create Your" accent="Doctor Account" art={illustrations.doctor} artWidth={440}
      lead="Join MediVault and help provide better healthcare."
    >
      <CardHeader badge={<Icon name="doctor" size={36} />} title="Doctor Registration" subtitle="Create your professional account" />
      <form className="form" onSubmit={form.handleSubmit} noValidate ref={form.formRef}>
        {form.formError && <Alert tone="error">{form.formError}</Alert>}
        <div className="form__grid">
          <TextField {...form.field('fullName')} label="Full Name" icon="user" required placeholder="Enter your full name" autoComplete="name" />
          <TextField {...form.field('email')} type="email" label="Email Address" icon="mail" required placeholder="you@hospital.com" autoComplete="email" />
          <TextField {...form.field('phone')} type="tel" label="Phone Number" icon="phone" required placeholder="+92 300 1234567" autoComplete="tel" />
          <SelectField {...form.field('specialization')} label="Medical Specialization" icon="stethoscope" required placeholder="Select specialization" options={SPECIALIZATIONS} />
          <TextField {...form.field('licenseNumber')} label="Medical License / Registration No." icon="idCard" required placeholder="Enter license number" />
          <TextField {...form.field('qualifications')} label="Qualifications" icon="cap" required placeholder="e.g. MBBS, FCPS" />
          <SelectField {...form.field('experience')} label="Years of Experience" icon="bag" required placeholder="Select experience" options={EXPERIENCE_RANGES} />
          <TextField {...form.field('hospital')} label="Hospital / Clinic Affiliation" icon="building" placeholder="Enter hospital name (optional)" />
          <PasswordField {...form.field('password')} label="Password" icon="lock" required placeholder="Create a strong password" autoComplete="new-password" />
          <PasswordField {...form.field('confirmPassword')} label="Confirm Password" icon="lock" required placeholder="Confirm your password" autoComplete="new-password" />
          <PasswordStrengthMeter password={form.values.password} />
        </div>
        <Alert tone="info">
          Your professional credentials will be reviewed by our administration team. You will receive access to the
          Doctor Dashboard after your account is approved.
        </Alert>
        <Checkbox {...form.checkbox('acceptTerms')}>
          I agree to the <LegalLink kind="terms">Terms and Conditions</LegalLink> and <LegalLink kind="privacy">Privacy Policy</LegalLink>
        </Checkbox>
        <Button type="submit" className="mv-btn--lg" loading={form.submitting} loadingLabel="Submitting…" leading={<Icon name="userPlus" size={22} />}>
          Create Doctor Account
        </Button>
      </form>
      <div className="divider"><span>or</span></div>
      <p className="mv-card__foot">Already have an account? <Link to={AUTH_ROUTES.login} className="link">Sign In</Link></p>
    </AuthLayout>
  );
}
