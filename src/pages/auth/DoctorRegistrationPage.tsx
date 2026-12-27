import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout';
import DocumentFields from '../../components/auth/DocumentFields';
import LegalLink from '../../components/auth/LegalLink';
import SteppedForm, { type FormStep } from '../../components/auth/SteppedForm';
import Alert from '../../components/auth/ui/Alert';
import Checkbox from '../../components/auth/ui/Checkbox';
import FileField from '../../components/auth/ui/FileField';
import Icon from '../../components/auth/ui/Icon';
import PasswordField from '../../components/auth/ui/PasswordField';
import PasswordStrengthMeter from '../../components/auth/ui/PasswordStrengthMeter';
import SelectField from '../../components/auth/ui/SelectField';
import TextField from '../../components/auth/ui/TextField';
import { illustrations } from '../../assets/auth';
import { DOCUMENTS, requiredDocuments } from '../../config/doctorDocuments';
import { GENDERS, SPECIALIZATIONS } from '../../config/formOptions';
import { useAuth } from '../../hooks/useAuth';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useForm } from '../../hooks/useForm';
import { AUTH_ROUTES } from '../../routes/paths';
import type { DoctorPendingState, DoctorValues } from '../../types/auth';
import { validateDoctor } from '../../utils/validation/authValidation';
import { formatCnic } from '../../utils/validation/rules';

const INITIAL: DoctorValues = {
  fullName: '', cnic: '', dateOfBirth: '', gender: '', phone: '', city: '', photo: null,
  licenseNumber: '', licenseExpiry: '', specialization: '', qualifications: '', college: '', graduationYear: '', experience: '', hospital: '',
  cnicFront: null, cnicBack: null, licenseFile: null, degreeFile: null, specializationFile: null, experienceFile: null,
  email: '', password: '', confirmPassword: '', acceptTerms: false,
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
      fields: ['fullName', 'cnic', 'dateOfBirth', 'gender', 'phone', 'city', 'photo'],
      content: (
        <div className="form__grid">
          <TextField {...form.field('fullName')} label="Full Name (as on CNIC)" icon="user" required placeholder="Enter your full name" autoComplete="name" />
          <TextField {...form.field('cnic')} onChange={(e) => form.setValue('cnic', formatCnic(e.target.value))} label="CNIC Number" icon="idCard" required placeholder="34201-1234567-1" inputMode="numeric" autoComplete="off" />
          <TextField {...form.field('dateOfBirth')} type="date" label="Date of Birth" icon="calendar" required autoComplete="bday" />
          <SelectField {...form.field('gender')} label="Gender" icon="gender" required placeholder="Select gender" options={GENDERS} />
          <TextField {...form.field('phone')} type="tel" label="Phone Number" icon="phone" required placeholder="+92 300 1234567" autoComplete="tel" />
          <TextField {...form.field('city')} label="City" icon="pin" required placeholder="e.g. Gujrat" autoComplete="address-level2" />
          <div className="span-2">
            <FileField {...form.file('photo')} label="Profile Photo" hint="Optional, shown to patients" icon="camera" accept="image/jpeg,image/png" />
          </div>
        </div>
      ),
    },
    {
      label: 'Your work',
      lead: 'Tell us about your medical background',
      fields: ['licenseNumber', 'licenseExpiry', 'specialization', 'qualifications', 'college', 'graduationYear', 'experience', 'hospital'],
      content: (
        <div className="form__grid">
          <TextField {...form.field('licenseNumber')} label="PMDC Registration No." icon="stethoscope" required placeholder="Enter your PMDC number" />
          <TextField {...form.field('licenseExpiry')} type="date" label="License Expiry Date" icon="calendar" required />
          <SelectField {...form.field('specialization')} label="Specialization" icon="doctor" required placeholder="Select specialization" options={SPECIALIZATIONS} />
          <TextField {...form.field('qualifications')} label="Qualifications" icon="cap" required placeholder="e.g. MBBS, FCPS" />
          <TextField {...form.field('college')} label="Medical College" icon="building" required placeholder="Where you graduated" />
          <TextField {...form.field('graduationYear')} label="Graduation Year" icon="calendar" required placeholder="e.g. 2018" inputMode="numeric" maxLength={4} />
          <TextField {...form.field('experience')} label="Years of Experience" icon="bag" required placeholder="e.g. 5" inputMode="numeric" maxLength={2} />
          <TextField {...form.field('hospital')} label="Hospital / Clinic" icon="building" placeholder="Optional" />
        </div>
      ),
    },
    {
      label: 'Documents',
      lead: 'Show us that you are a doctor',
      fields: DOCUMENTS.map(({ field }) => field),
      content: (
        <>
          <DocumentFields form={form} kinds={DOCUMENTS.map(({ kind }) => kind)} required={requiredDocuments(form.values.specialization)} />
          <p className="uploads__note">PDF, JPG or PNG, up to 5 MB each. Only the administrator can see them.</p>
        </>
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
          <Alert tone="info">
            Our administration team checks your details and documents. You can open the Doctor Dashboard after your
            account is approved.
          </Alert>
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
