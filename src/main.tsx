import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/auth/tokens.css';
import './styles/auth/base.css';
import './styles/auth/layout.css';
import './styles/auth/forms.css';
import './styles/auth/status.css';
import './styles/patient/global.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
