import { useEffect, useLayoutEffect } from 'react';

/**
 * While the Patient Dashboard is mounted:
 *  - `body.mv-patient` switches on the dashboard's element-level styles (see styles/patient/*.css)
 *  - the tab title is the dashboard's original "MediVault"
 * On unmount (e.g. logout) both are undone, and the dark theme attribute is removed, because the
 * dashboard's dark mode inverts the whole <html> element and must never reach the Login screen.
 */
export function usePatientDocumentScope() {
  useLayoutEffect(() => {
    document.body.classList.add('mv-patient');
    return () => {
      document.body.classList.remove('mv-patient');
      delete document.documentElement.dataset.theme;
    };
  }, []);

  useEffect(() => {
    document.title = 'MediVault';
  }, []);
}
