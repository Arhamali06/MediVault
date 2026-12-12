import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { Role } from '../types/auth';
import { AUTH_ROUTES, ROLE_HOME } from './paths';

/** Auth screens (login, sign-up...): signed-in users are sent to their dashboard instead. */
export function GuestOnlyRoute() {
  const { user } = useAuth();
  const home = user ? ROLE_HOME[user.role] : undefined;
  return home ? <Navigate to={home} replace /> : <Outlet />;
}

/** Dashboard area: unauthenticated visitors go to Login; other roles go to their own home. */
export function ProtectedRoute({ role }: { role: Role }) {
  const { user } = useAuth();
  if (!user) return <Navigate to={AUTH_ROUTES.login} replace />;
  if (user.role !== role) return <Navigate to={ROLE_HOME[user.role] ?? AUTH_ROUTES.login} replace />;
  return <Outlet />;
}

/** "/" and unknown URLs: Login for guests, the dashboard for signed-in users. */
export function RootRedirect() {
  const { user } = useAuth();
  return <Navigate to={(user && ROLE_HOME[user.role]) || AUTH_ROUTES.login} replace />;
}
