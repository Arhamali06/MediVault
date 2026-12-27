import { Navigate, Route, Routes } from 'react-router-dom';
import AdminLayout from '../layouts/AdminLayout';
import DoctorLayout from '../layouts/DoctorLayout';
import PatientLayout from '../layouts/PatientLayout';
import AdminActivityPage from '../pages/admin/Activity/ActivityPage';
import AdminAnalyticsPage from '../pages/admin/Analytics/AnalyticsPage';
import AdminAppointmentsPage from '../pages/admin/Appointments/AppointmentsPage';
import AdminDoctorsPage from '../pages/admin/Doctors/DoctorsPage';
import AdminNotificationsPage from '../pages/admin/Notifications/NotificationsPage';
import AdminOverviewPage from '../pages/admin/Overview/OverviewPage';
import AdminPatientsPage from '../pages/admin/Patients/PatientsPage';
import AdminSettingsPage from '../pages/admin/Settings/SettingsPage';
import AdminUsersPage from '../pages/admin/Users/UsersPage';
import DoctorCorrectionPage from '../pages/auth/DoctorCorrectionPage';
import DoctorPendingPage from '../pages/auth/DoctorPendingPage';
import DoctorRegistrationPage from '../pages/auth/DoctorRegistrationPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import LoginPage from '../pages/auth/LoginPage';
import PatientRegistrationPage from '../pages/auth/PatientRegistrationPage';
import RoleSelectionPage from '../pages/auth/RoleSelectionPage';
import DoctorAppointmentsPage from '../pages/doctor/Appointments/AppointmentsPage';
import DoctorAssistantPage from '../pages/doctor/AiAssistant/AiAssistantPage';
import DoctorOverviewPage from '../pages/doctor/Overview/OverviewPage';
import DoctorPatientsPage from '../pages/doctor/Patients/PatientsPage';
import DoctorRecordsPage from '../pages/doctor/Records/RecordsPage';
import DoctorSettingsPage from '../pages/doctor/Settings/SettingsPage';
import AiAssistantPage from '../pages/patient/AiAssistant/AiAssistantPage';
import AppointmentsPage from '../pages/patient/Appointments/AppointmentsPage';
import FindDoctorsPage from '../pages/patient/FindDoctors/FindDoctorsPage';
import MedicalHistoryPage from '../pages/patient/MedicalHistory/MedicalHistoryPage';
import MedicalRecordsPage from '../pages/patient/MedicalRecords/MedicalRecordsPage';
import OverviewPage from '../pages/patient/Overview/OverviewPage';
import SettingsPage from '../pages/patient/Settings/SettingsPage';
import SharedRecordsPage from '../pages/patient/SharedRecords/SharedRecordsPage';
import { GuestOnlyRoute, ProtectedRoute, RootRedirect } from './guards';
import {
  ADMIN_BASE,
  ADMIN_ROUTES,
  AUTH_ROUTES,
  DOCTOR_BASE,
  DOCTOR_ROUTES,
  PATIENT_BASE,
  PATIENT_ROUTES,
} from './paths';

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
        <Route path={AUTH_ROUTES.doctorCorrection} element={<DoctorCorrectionPage />} />
      </Route>

      {/* Patient Dashboard (requires a signed-in patient). */}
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

      {/* Doctor Dashboard (requires a signed-in doctor). */}
      <Route path={DOCTOR_BASE} element={<ProtectedRoute role="doctor" />}>
        <Route element={<DoctorLayout />}>
          <Route index element={<DoctorOverviewPage />} />
          <Route path="appointments" element={<DoctorAppointmentsPage />} />
          <Route path="patients" element={<DoctorPatientsPage />} />
          <Route path="records" element={<DoctorRecordsPage />} />
          <Route path="assistant" element={<DoctorAssistantPage />} />
          <Route path="settings" element={<DoctorSettingsPage />} />
          <Route path="*" element={<Navigate to={DOCTOR_ROUTES.home} replace />} />
        </Route>
      </Route>

      {/* Admin Dashboard (requires the administrator, who signs in on the same Login screen). */}
      <Route path={ADMIN_BASE} element={<ProtectedRoute role="admin" />}>
        <Route element={<AdminLayout />}>
          <Route index element={<AdminOverviewPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="doctors" element={<AdminDoctorsPage />} />
          <Route path="patients" element={<AdminPatientsPage />} />
          <Route path="appointments" element={<AdminAppointmentsPage />} />
          <Route path="activity" element={<AdminActivityPage />} />
          <Route path="notifications" element={<AdminNotificationsPage />} />
          <Route path="analytics" element={<AdminAnalyticsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="*" element={<Navigate to={ADMIN_ROUTES.home} replace />} />
        </Route>
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
