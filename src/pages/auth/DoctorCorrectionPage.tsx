import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import AuthLayout from '../../layouts/AuthLayout';
import CardHeader from '../../components/auth/CardHeader';
import DocumentFields from '../../components/auth/DocumentFields';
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
import type { CorrectionValues, DoctorCorrection } from '../../types/auth';
import { correctionValidator } from '../../utils/validation/authValidation';
import { formatCnic } from '../../utils/validation/rules';

function CorrectionForm({ correction, onSent }: { correction: DoctorCorrection; onSent: () => void }) {
  const { submitDoctorCorrection } = useAuth();
  const { documents, message, cnic, licenseNumber, licenseExpiry } = correction;
  const validate = useMemo(() => correctionValidator(documents), [documents]);
  const form = useForm<CorrectionValues>({
    initialValues: {
      cnic, licenseNumber, licenseExpiry, cnicFront: null, cnicBack: null, licenseFile: null, degreeFile: null,
      specializationFile: null, experienceFile: null,
    },
    validate,
    onSubmit: async (values) => {
      await submitDoctorCorrection(values);
      onSent();
    },
  });

  return (
    <>
      <CardHeader badge={<Icon name="file" size={34} />} title="Send your documents" subtitle="The administrator needs these from you again" />
      <form className="form" onSubmit={form.handleSubmit} noValidate ref={form.formRef}>
        {form.formError && <Alert tone="error">{form.formError}</Alert>}
        <Alert tone="info"><strong>Message from the administrator:</strong> {message}</Alert>
        <DocumentFields form={form} kinds={documents} required={documents} />
        <p className="uploads__note">PDF, JPG or PNG, up to 5 MB each. Only the administrator can see them.</p>
        {(documents.includes('CNIC front') || documents.includes('Medical license')) && (
          <div className="form__grid">
            {documents.includes('CNIC front') && (
              <TextField {...form.field('cnic')} onChange={(e) => form.setValue('cnic', formatCnic(e.target.value))} className="span-2" label="CNIC Number" icon="idCard" required placeholder="34201-1234567-1" inputMode="numeric" />
            )}
            {documents.includes('Medical license') && (
              <>
                <TextField {...form.field('licenseNumber')} label="PMDC Registration No." icon="stethoscope" required placeholder="Enter your PMDC number" />
                <TextField {...form.field('licenseExpiry')} type="date" label="License Expiry Date" icon="calendar" required />
              </>
            )}
          </div>
        )}
        <Button type="submit" className="mv-btn--lg" loading={form.submitting} loadingLabel="Sending…">Send documents</Button>
      </form>
    </>
  );
}

/** Opens after a doctor signed in whose application was sent back. */
export default function DoctorCorrectionPage() {
  useDocumentTitle('Send Documents');
  const { getDoctorCorrection } = useAuth();
  const navigate = useNavigate();
  const [correction] = useState(getDoctorCorrection);
  const [sent, setSent] = useState(false);
  if (!correction) return <Navigate to={AUTH_ROUTES.login} replace />;

  return (
    <AuthLayout
      wide title="Almost" accent="There" art={illustrations.doctor} artWidth={440}
      lead="Send what is missing, and we will check your application again."
    >
      {sent ? (
        <StatusPanel
          icon="check" title="Your documents were sent"
          actions={<Button type="button" className="mv-btn--lg" onClick={() => navigate(AUTH_ROUTES.login, { replace: true })}>Back to Login</Button>}
        >
          The administrator will check your application again. You can sign in once it is approved.
        </StatusPanel>
      ) : (
        <CorrectionForm correction={correction} onSent={() => setSent(true)} />
      )}
    </AuthLayout>
  );
}
