import type { AuthService } from './authService';
import { mockAuthService } from './mockAuthService';

/**
 * THE swap point. Replace `mockAuthService` with a Supabase-backed implementation of `AuthService`
 * and the rest of the app (context, guards, pages) keeps working unchanged.
 */
export const authService: AuthService = mockAuthService;

export { AuthError } from './authError';
export type { AuthService } from './authService';
