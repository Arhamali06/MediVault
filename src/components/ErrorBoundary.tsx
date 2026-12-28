import { Component, type ErrorInfo, type ReactNode } from 'react';
import { CLINIC_KEY, DOCTOR_STORAGE_KEY } from '../context/persistence';
import { CREDENTIALS_KEY } from '../services/auth/mockCredentials';
import { clearFiles } from '../utils/fileStore';

/** Shows a recovery screen instead of a blank page when something in the app crashes. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('MediVault crashed.', error, info.componentStack);
  }

  private reset = async () => {
    const sure = window.confirm(
      'Reset all dashboards (records, uploaded files, appointments, sharing, profiles and registered accounts) to the sample data? This cannot be undone.',
    );
    if (!sure) return;
    try {
      localStorage.removeItem(CLINIC_KEY);
      localStorage.removeItem(CREDENTIALS_KEY);
      Object.keys(localStorage)
        .filter((key) => key.startsWith(DOCTOR_STORAGE_KEY))
        .forEach((key) => localStorage.removeItem(key));
    } catch {
      /* storage blocked: reloading is all we can do */
    }
    await clearFiles();
    window.location.reload();
  };

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="crash" role="alert">
        <h1>Something went wrong</h1>
        <p>
          MediVault ran into a problem. Reloading usually fixes it. If it keeps happening, reset the
          dashboard data saved in this browser.
        </p>
        <div>
          <button type="button" className="mv-btn" onClick={() => window.location.reload()}>
            Reload
          </button>
          <button type="button" className="mv-btn mv-btn--ghost" onClick={() => void this.reset()}>
            Reset saved data
          </button>
        </div>
      </main>
    );
  }
}
