import type { Role } from '../types/auth';

/** Id of the one administrator in the shared data and the audit log. */
export const ADMIN_ID = 'admin';

/** Roles whose dashboards exist (see also `ROLE_HOME` in routes/paths.ts). */
export const IMPLEMENTED_ROLES: readonly Role[] = ['patient', 'doctor', 'admin'];

export const isRoleImplemented = (role: Role): boolean => IMPLEMENTED_ROLES.includes(role);
