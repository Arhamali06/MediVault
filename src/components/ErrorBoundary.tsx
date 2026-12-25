import { Component, type ErrorInfo, type ReactNode } from 'react';
import { DOCTOR_STORAGE_KEY } from '../context/doctorPersistence';
import { STORAGE_KEY } from '../context/persistence';
import { DOCTOR_BASE } from '../routes/paths';

/** Shows a recovery screen instead of a blank page when something in the app crashes. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('MediVault crashed.', error, info.componentStack);
  }

  private reset = () => {
    const sure = window.confirm(
      'Reset this dashboard (records, appointments and profile) to the sample data? This cannot be undone.',
    );
    if (!sure) return;
    try {
      const onDoctorSide = window.location.pathname.startsWith(DOCTOR_BASE);
      localStorage.removeItem(onDoctorSide ? DOCTOR_STORAGE_KEY : STORAGE_KEY);
    } catch {
      /* storage blocked: reloading is all we can do */
    }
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
          <button type="button" className="mv-btn mv-btn--ghost" onClick={this.reset}>
            Reset saved data
          </button>
        </div>
      </main>
    );
  }
}
