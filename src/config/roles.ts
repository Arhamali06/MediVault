import type { Role } from '../types/auth';

/**
 * Roles whose dashboards exist today. Doctor and Admin dashboards have not been built yet, so those
 * roles cannot sign in. Add a role here (and a `ROLE_HOME` entry in routes/paths.ts) when it ships.
 */
export const IMPLEMENTED_ROLES: readonly Role[] = ['patient'];

export const isRoleImplemented = (role: Role): boolean => IMPLEMENTED_ROLES.includes(role);
