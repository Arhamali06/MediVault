import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import AppRoutes from './routes/AppRoutes';
// Dashboard stylesheets that must come after every component/page stylesheet (cascade order is
// preserved from the original project: its media queries win over page-scoped styles).
import './styles/patient/interactions.css';
import './styles/patient/responsive.css';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
