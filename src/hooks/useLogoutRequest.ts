import { useCallback } from 'react';
import { useApp } from '../context/AppStore';
import { useAuth } from './useAuth';

/**
 * Opens the dashboard's confirm dialog and, on confirmation, signs the user out.
 * Once `user` becomes null the route guard sends them to the Login screen.
 */
export function useLogoutRequest() {
  const { openModal } = useApp();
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
