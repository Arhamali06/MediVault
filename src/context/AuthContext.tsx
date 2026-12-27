import { createContext, useCallback, useMemo, useState, type ReactNode } from 'react';
import { isRoleImplemented } from '../config/roles';
import { AuthError, authService, type AuthService } from '../services/auth';
import type { LoginValues, User } from '../types/auth';

export interface AuthContextValue {
  user: User | null;
  login: (values: LoginValues) => Promise<User>;
  logout: () => Promise<void>;
  changePassword: AuthService['changePassword'];
  registerPatient: AuthService['registerPatient'];
  registerDoctor: AuthService['registerDoctor'];
  requestPasswordReset: AuthService['requestPasswordReset'];
  getDoctorVerificationStatus: AuthService['getDoctorVerificationStatus'];
  getDoctorCorrection: AuthService['getDoctorCorrection'];
  submitDoctorCorrection: AuthService['submitDoctorCorrection'];
  getRememberedEmail: AuthService['getRememberedEmail'];
}

export const AuthContext = createContext<AuthContextValue | null>(null);

function restoreUser(): User | null {
  const restored = authService.getCurrentUser();
  return restored && isRoleImplemented(restored.role) ? restored : null;
}

/** Holds the signed-in user. All backend access goes through `authService` (see services/auth). */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(restoreUser);

  const login = useCallback(async (values: LoginValues) => {
    const signedIn = await authService.signIn(values);
    if (!isRoleImplemented(signedIn.role)) {
      await authService.signOut();
      throw new AuthError(
        'ROLE_NOT_AVAILABLE',
        `The ${signedIn.role} dashboard is not available yet.`,
      );
    }
    setUser(signedIn);
    return signedIn;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.signOut();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      login,
      logout,
      changePassword: authService.changePassword,
      registerPatient: authService.registerPatient,
      registerDoctor: authService.registerDoctor,
      requestPasswordReset: authService.requestPasswordReset,
      getDoctorVerificationStatus: authService.getDoctorVerificationStatus,
      getDoctorCorrection: authService.getDoctorCorrection,
      submitDoctorCorrection: authService.submitDoctorCorrection,
      getRememberedEmail: authService.getRememberedEmail,
    }),
    [user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
