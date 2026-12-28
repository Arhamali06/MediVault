import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/auth/tokens.css';
import './styles/auth/base.css';
import './styles/auth/layout.css';
import './styles/auth/forms.css';
import './styles/auth/status.css';
import './styles/patient/global.css';
import './styles/scale.css';
import './styles/dark.css';
import App from './App';
import { applyTheme, loadTheme } from './utils/theme';

applyTheme(loadTheme()); // before the first paint, so a dark page does not flash white

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
