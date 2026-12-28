import { BrowserRouter } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import AppRoutes from './routes/AppRoutes';
// Dashboard stylesheets that must come after every component/page stylesheet (cascade order is
// preserved from the original project: its media queries win over page-scoped styles).
import './styles/patient/interactions.css';
import './styles/patient/responsive.css';
import './styles/doctor/doctor.css';
import './styles/doctor/responsive.css';
import './styles/admin/admin.css';
import './styles/sidebar.css';
import './styles/look.css';
import './styles/phone.css';
import './styles/modern.css';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
