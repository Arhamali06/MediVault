import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout';
import LegalLink from '../../components/auth/LegalLink';
import SteppedForm, { type FormStep } from '../../components/auth/SteppedForm';
import Alert from '../../components/auth/ui/Alert';
import Checkbox from '../../components/auth/ui/Checkbox';
import Icon from '../../components/auth/ui/Icon';
import PasswordField from '../../components/auth/ui/PasswordField';
import PasswordStrengthMeter from '../../components/auth/ui/PasswordStrengthMeter';
import SelectField from '../../components/auth/ui/SelectField';
import TextField from '../../components/auth/ui/TextField';
import { illustrations } from '../../assets/auth';
import { SPECIALIZATIONS } from '../../config/formOptions';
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

  const steps: FormStep<DoctorValues>[] = [
    {
      label: 'About you',
      lead: 'First, tell us who you are',
      fields: ['fullName', 'phone'],
      content: (
        <>
          <div className="form__grid">
            <TextField {...form.field('fullName')} label="Full Name" icon="user" required placeholder="Enter your full name" autoComplete="name" />
            <TextField {...form.field('phone')} type="tel" label="Phone Number" icon="phone" required placeholder="+92 300 1234567" autoComplete="tel" />
          </div>
          <Alert tone="info">
            Your professional credentials will be reviewed by our administration team. You will receive access to the
            Doctor Dashboard after your account is approved.
          </Alert>
        </>
      ),
    },
    {
      label: 'Your work',
      lead: 'Tell us about your medical background',
      fields: ['specialization', 'qualifications', 'licenseNumber', 'experience', 'hospital'],
      content: (
        <div className="form__grid">
          <SelectField {...form.field('specialization')} label="Medical Specialization" icon="stethoscope" required placeholder="Select specialization" options={SPECIALIZATIONS} />
          <TextField {...form.field('qualifications')} label="Qualifications" icon="cap" required placeholder="e.g. MBBS, FCPS" />
          <TextField {...form.field('licenseNumber')} label="Medical License No." icon="idCard" required placeholder="Enter license number" />
          <TextField {...form.field('experience')} label="Years of Experience" icon="bag" required placeholder="e.g. 5" inputMode="numeric" maxLength={2} />
          <TextField {...form.field('hospital')} className="span-2" label="Hospital / Clinic Affiliation" icon="building" placeholder="Enter hospital name (optional)" />
        </div>
      ),
    },
    {
      label: 'Account',
      lead: 'Choose how you will sign in',
      fields: ['email', 'password', 'confirmPassword', 'acceptTerms'],
      content: (
        <>
          <div className="form__grid">
            <TextField {...form.field('email')} className="span-2" type="email" label="Email Address" icon="mail" required placeholder="you@hospital.com" autoComplete="email" />
            <PasswordField {...form.field('password')} label="Password" icon="lock" required placeholder="Create a strong password" autoComplete="new-password" />
            <PasswordField {...form.field('confirmPassword')} label="Confirm Password" icon="lock" required placeholder="Confirm your password" autoComplete="new-password" />
            <PasswordStrengthMeter password={form.values.password} />
          </div>
          <Checkbox {...form.checkbox('acceptTerms')}>
            I agree to the <LegalLink kind="terms">Terms and Conditions</LegalLink> and <LegalLink kind="privacy">Privacy Policy</LegalLink>
          </Checkbox>
        </>
      ),
    },
  ];

  return (
    <AuthLayout
      wide showBack title="Create Your" accent="Doctor Account" art={illustrations.doctor} artWidth={440}
      lead="Join MediVault and help provide better healthcare."
    >
      <SteppedForm
        form={form} steps={steps} badge={<Icon name="doctor" size={36} />} title="Doctor Registration"
        submitLabel="Create Account" submittingLabel="Submitting…"
      />
      <div className="divider"><span>or</span></div>
      <p className="mv-card__foot">Already have an account? <Link to={AUTH_ROUTES.login} className="link">Sign In</Link></p>
    </AuthLayout>
  );
}
