import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { Role } from '../types/auth';
import { AUTH_ROUTES, ROLE_HOME, pathAfterLogin, type LoginRedirectState } from './paths';

/** Auth screens (login, sign-up...): signed-in users are sent to their dashboard instead. */
export function GuestOnlyRoute() {
  const { user } = useAuth();
  const { state } = useLocation();
  const home = user ? pathAfterLogin(user.role, state) : undefined;
  return home ? <Navigate to={home} replace /> : <Outlet />;
}

/** Dashboard area: unauthenticated visitors go to Login; other roles go to their own home. */
export function ProtectedRoute({ role }: { role: Role }) {
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  // Someone who was signed in here and now is not has logged out: their next sign-in starts at home.
  // Only a visitor who arrived signed out is brought back to the page they asked for.
  const [arrivedSignedIn] = useState(Boolean(user));
  if (!user) {
    const state: LoginRedirectState = arrivedSignedIn ? {} : { from: pathname + search };
    return <Navigate to={AUTH_ROUTES.login} replace state={state} />;
  }
  if (user.role !== role) return <Navigate to={ROLE_HOME[user.role] ?? AUTH_ROUTES.login} replace />;
  return <Outlet />;
}

/** "/" and unknown URLs: Login for guests, the dashboard for signed-in users. */
export function RootRedirect() {
  const { user } = useAuth();
  return <Navigate to={(user && ROLE_HOME[user.role]) || AUTH_ROUTES.login} replace />;
}
