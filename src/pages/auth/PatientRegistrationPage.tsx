import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout';
import LegalLink from '../../components/auth/LegalLink';
import StatusPanel from '../../components/auth/StatusPanel';
import SteppedForm, { type FormStep } from '../../components/auth/SteppedForm';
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

  const steps: FormStep<PatientValues>[] = [
    {
      label: 'About you',
      lead: 'First, tell us who you are',
      fields: ['fullName', 'dateOfBirth', 'gender'],
      content: (
        <div className="form__grid">
          <TextField {...form.field('fullName')} className="span-2" label="Full Name" icon="user" required placeholder="Enter your full name" autoComplete="name" />
          <TextField {...form.field('dateOfBirth')} type="date" max={today} label="Date of Birth" icon="calendar" required autoComplete="bday" />
          <SelectField {...form.field('gender')} label="Gender" icon="gender" required placeholder="Select gender" options={GENDERS} />
        </div>
      ),
    },
    {
      label: 'Contact',
      lead: 'How can your doctors reach you?',
      fields: ['phone', 'bloodGroup', 'address'],
      content: (
        <div className="form__grid">
          <TextField {...form.field('phone')} type="tel" label="Phone Number" icon="phone" required placeholder="+92 300 1234567" autoComplete="tel" />
          <SelectField {...form.field('bloodGroup')} label="Blood Group" icon="drop" placeholder="Select blood group" options={BLOOD_GROUPS} />
          <TextField {...form.field('address')} className="span-2" label="Address" icon="pin" placeholder="Enter your address (optional)" autoComplete="street-address" />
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
            <TextField {...form.field('email')} className="span-2" type="email" label="Email Address" icon="mail" required placeholder="you@example.com" autoComplete="email" />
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
      wide showBack title="Create Your" accent="Patient Account" art={illustrations.clipboard} artWidth={470}
      lead="Take control of your healthcare journey with MediVault."
    >
      {result ? (
        <StatusPanel
          icon="check" title="Your account is ready"
          actions={
            <Button type="button" onClick={() => navigate(AUTH_ROUTES.login)}>
              Continue to Sign In
            </Button>
          }
        >
          Welcome to MediVault! Your account <strong>{result.email}</strong> was created. {result.message}
        </StatusPanel>
      ) : (
        <>
          <SteppedForm
            form={form} steps={steps} badge={<Icon name="user" size={34} />} title="Patient Registration"
            submitLabel="Create Account" submittingLabel="Creating account…"
          />
          <div className="rule-line" />
          <p className="mv-card__foot">Already have an account? <Link to={AUTH_ROUTES.login} className="link">Sign In</Link></p>
        </>
      )}
    </AuthLayout>
  );
}
