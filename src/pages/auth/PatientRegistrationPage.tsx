import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout';
import CardHeader from '../../components/auth/CardHeader';
import LegalLink from '../../components/auth/LegalLink';
import StatusPanel from '../../components/auth/StatusPanel';
import Alert from '../../components/auth/ui/Alert';
import Button from '../../components/auth/ui/Button';
import Checkbox from '../../components/auth/ui/Checkbox';
import Icon from '../../components/auth/ui/Icon';
import PasswordField from '../../components/auth/ui/PasswordField';
import PasswordStrengthMeter from '../../components/auth/ui/PasswordStrengthMeter';
import SelectField from '../../components/auth/ui/SelectField';
import TextField from '../../components/auth/ui/TextField';
import { illustrations } from '../../assets/auth';
import { BLOOD_GROUPS, GENDERS } from '../../config/formOptions';
import { useAuth } from '../../hooks/useAuth';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useForm } from '../../hooks/useForm';
import { AUTH_ROUTES } from '../../routes/paths';
import { todayKey } from '../../utils/dates';
import type { PatientValues, RegistrationResult } from '../../types/auth';
import { validatePatient } from '../../utils/validation/authValidation';

const INITIAL: PatientValues = {
  fullName: '', email: '', phone: '', dateOfBirth: '', gender: '', bloodGroup: '',
  address: '', password: '', confirmPassword: '', acceptTerms: false,
};

export default function PatientRegistrationPage() {
  useDocumentTitle('Patient Registration');
  const { registerPatient } = useAuth();
  const navigate = useNavigate();
  const [result, setResult] = useState<RegistrationResult | null>(null);
  const today = todayKey();

  const form = useForm<PatientValues>({
    initialValues: INITIAL,
    validate: validatePatient,
    onSubmit: async (values) => {
      setResult(await registerPatient(values));
    },
  });

  return (
    <AuthLayout
      wide showBack title="Create Your" accent="Patient Account" art={illustrations.clipboard} artWidth={470}
      lead="Take control of your healthcare journey with MediVault."
    >
      {result ? (
        <StatusPanel
          icon="check" title={result.accountCreated ? 'Your account is ready' : 'Registration details verified'}
          actions={
            <Button type="button" onClick={() => navigate(AUTH_ROUTES.login)}>
              {result.accountCreated ? 'Continue to Sign In' : 'Back to Sign In'}
            </Button>
          }
        >
          Thanks! Your details for <strong>{result.email}</strong> passed validation. {result.message}
        </StatusPanel>
      ) : (
        <>
          <CardHeader badge={<Icon name="user" size={34} />} title="Patient Registration" subtitle="Fill in your details to create your account" />
          <form className="form" onSubmit={form.handleSubmit} noValidate ref={form.formRef}>
            {form.formError && <Alert tone="error">{form.formError}</Alert>}
            <div className="form__grid">
              <TextField {...form.field('fullName')} label="Full Name" icon="user" required placeholder="Enter your full name" autoComplete="name" />
              <TextField {...form.field('email')} type="email" label="Email Address" icon="mail" required placeholder="you@example.com" autoComplete="email" />
              <TextField {...form.field('phone')} type="tel" label="Phone Number" icon="phone" required placeholder="+92 300 1234567" autoComplete="tel" />
              <TextField {...form.field('dateOfBirth')} type="date" max={today} label="Date of Birth" icon="calendar" required autoComplete="bday" />
              <SelectField {...form.field('gender')} label="Gender" icon="gender" required placeholder="Select gender" options={GENDERS} />
              <SelectField {...form.field('bloodGroup')} label="Blood Group" icon="drop" placeholder="Select blood group" options={BLOOD_GROUPS} />
              <TextField {...form.field('address')} className="span-2" label="Address" icon="pin" placeholder="Enter your address (optional)" autoComplete="street-address" />
              <PasswordField {...form.field('password')} label="Password" icon="lock" required placeholder="Create a strong password" autoComplete="new-password" />
              <PasswordField {...form.field('confirmPassword')} label="Confirm Password" icon="lock" required placeholder="Confirm your password" autoComplete="new-password" />
              <PasswordStrengthMeter password={form.values.password} />
            </div>
            <Checkbox {...form.checkbox('acceptTerms')}>
              I agree to the <LegalLink kind="terms">Terms and Conditions</LegalLink> and <LegalLink kind="privacy">Privacy Policy</LegalLink>
            </Checkbox>
            <Button type="submit" className="mv-btn--lg" loading={form.submitting} loadingLabel="Creating account…" leading={<Icon name="userPlus" size={22} />}>
              Create Patient Account
            </Button>
          </form>
          <div className="rule-line" />
          <p className="mv-card__foot">Already have an account? <Link to={AUTH_ROUTES.login} className="link">Sign In</Link></p>
        </>
      )}
    </AuthLayout>
  );
}
