import { useEffect, useLayoutEffect } from 'react';

/**
 * While the Patient Dashboard is mounted:
 *  - `body.mv-patient` switches on the dashboard's element-level styles (see styles/patient/*.css)
 *  - the tab title is the dashboard's original "MediVault"
 * The styles are switched off again on unmount (e.g. logout).
 */
export function usePatientDocumentScope() {
  useLayoutEffect(() => {
    document.body.classList.add('mv-patient');
    return () => {
      document.body.classList.remove('mv-patient');
    };
  }, []);

  useEffect(() => {
    document.title = 'MediVault';
  }, []);
}
