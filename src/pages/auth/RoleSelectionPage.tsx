import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout';
import CardHeader from '../../components/auth/CardHeader';
import RoleCard, { type RoleOption } from '../../components/auth/RoleCard';
import Button from '../../components/auth/ui/Button';
import { illustrations } from '../../assets/auth';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AUTH_ROUTES } from '../../routes/paths';
import type { SignupRole } from '../../types/auth';

const ROLES: readonly RoleOption[] = [
  {
    id: 'patient', title: 'I’m a Patient',
    description: 'Keep your health records in one place and stay in touch with your doctors.',
    image: illustrations.clipboard, imageAlt: 'Medical clipboard protected by a shield',
    perks: ['Store and share records', 'Book appointments'],
  },
  {
    id: 'doctor', title: 'I’m a Doctor',
    description: 'Review shared records and coordinate care with your patients.',
    image: illustrations.doctor, imageAlt: 'Doctor with a stethoscope beside a patient chart',
    perks: ['Access shared records', 'Manage appointments'],
  },
];

const DESTINATION: Record<SignupRole, string> = {
  patient: AUTH_ROUTES.signupPatient,
  doctor: AUTH_ROUTES.signupDoctor,
};

export default function RoleSelectionPage() {
  useDocumentTitle('Create your account');
  const navigate = useNavigate();
  const [role, setRole] = useState<SignupRole | null>(null);

  return (
    <AuthLayout
      compact title="Join MediVault" art={illustrations.hero}
      lead="Create your account to manage your medical journey with confidence."
    >
      <CardHeader large title="Create your MediVault account" subtitle="Choose how you’ll use MediVault." />

      <div className="roles" role="radiogroup" aria-label="Account type">
        {ROLES.map((r) => <RoleCard key={r.id} option={r} selected={role === r.id} onSelect={setRole} />)}
      </div>

      <Button type="button" className="mv-btn--lg" disabled={!role} onClick={() => role && navigate(DESTINATION[role])}>
        Continue
      </Button>

      <div className="divider"><span>or</span></div>
      <p className="mv-card__foot">Already have an account? <Link to={AUTH_ROUTES.login} className="link">Sign In</Link></p>
    </AuthLayout>
  );
}
