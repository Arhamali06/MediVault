import { Navigate, Route, Routes } from 'react-router-dom';
import PatientLayout from '../layouts/PatientLayout';
import DoctorPendingPage from '../pages/auth/DoctorPendingPage';
import DoctorRegistrationPage from '../pages/auth/DoctorRegistrationPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import LoginPage from '../pages/auth/LoginPage';
import PatientRegistrationPage from '../pages/auth/PatientRegistrationPage';
import RoleSelectionPage from '../pages/auth/RoleSelectionPage';
import AiAssistantPage from '../pages/patient/AiAssistant/AiAssistantPage';
import AppointmentsPage from '../pages/patient/Appointments/AppointmentsPage';
import FindDoctorsPage from '../pages/patient/FindDoctors/FindDoctorsPage';
import MedicalHistoryPage from '../pages/patient/MedicalHistory/MedicalHistoryPage';
import MedicalRecordsPage from '../pages/patient/MedicalRecords/MedicalRecordsPage';
import OverviewPage from '../pages/patient/Overview/OverviewPage';
import SettingsPage from '../pages/patient/Settings/SettingsPage';
import SharedRecordsPage from '../pages/patient/SharedRecords/SharedRecordsPage';
import { GuestOnlyRoute, ProtectedRoute, RootRedirect } from './guards';
import { AUTH_ROUTES, PATIENT_BASE, PATIENT_ROUTES } from './paths';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      {/* Authentication (guests only) */}
      <Route element={<GuestOnlyRoute />}>
        <Route path={AUTH_ROUTES.login} element={<LoginPage />} />
        <Route path={AUTH_ROUTES.signup} element={<RoleSelectionPage />} />
        <Route path={AUTH_ROUTES.signupPatient} element={<PatientRegistrationPage />} />
        <Route path={AUTH_ROUTES.signupDoctor} element={<DoctorRegistrationPage />} />
        <Route path={AUTH_ROUTES.forgotPassword} element={<ForgotPasswordPage />} />
        <Route path={AUTH_ROUTES.doctorPending} element={<DoctorPendingPage />} />
      </Route>

      {/* Patient Dashboard (requires a signed-in patient). Doctor / Admin dashboards: not built yet. */}
      <Route path={PATIENT_BASE} element={<ProtectedRoute role="patient" />}>
        <Route element={<PatientLayout />}>
          <Route index element={<OverviewPage />} />
          <Route path="records" element={<MedicalRecordsPage />} />
          <Route path="history" element={<MedicalHistoryPage />} />
          <Route path="doctors" element={<FindDoctorsPage />} />
          <Route path="appointments" element={<AppointmentsPage />} />
          <Route path="shared" element={<SharedRecordsPage />} />
          <Route path="assistant" element={<AiAssistantPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to={PATIENT_ROUTES.home} replace />} />
        </Route>
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
