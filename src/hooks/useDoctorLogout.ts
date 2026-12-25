import { useCallback } from 'react';
import { useDoctor } from '../context/DoctorStore';
import { useAuth } from './useAuth';

/** Asks for confirmation, then signs the doctor out. The route guard shows the Login screen. */
export function useDoctorLogout() {
  const { openModal } = useDoctor();
  const { logout } = useAuth();
  return useCallback(() => {
    openModal({
      kind: 'confirm',
      title: 'Log out?',
      message: 'You will be signed out of MediVault and returned to the sign-in screen.',
      confirmLabel: 'Log out',
      onConfirm: () => {
        void logout();
      },
    });
  }, [openModal, logout]);
}
