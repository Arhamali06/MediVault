import { Component, type ErrorInfo, type ReactNode } from 'react';
import { STORAGE_KEY } from '../context/persistence';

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
      'Reset your records, appointments, shares and profile to the sample data? This cannot be undone.',
    );
    if (!sure) return;
    try {
      localStorage.removeItem(STORAGE_KEY);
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
