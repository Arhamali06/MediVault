export type AuthErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_TAKEN'
  | 'ACCOUNT_BLOCKED'
  | 'CHANGES_REQUESTED'
  | 'ROLE_NOT_AVAILABLE'
  | 'UNKNOWN';

/** Error thrown by an auth service. `fieldErrors` lets the UI attach messages to inputs. */
export class AuthError extends Error {
  readonly code: AuthErrorCode;
  readonly fieldErrors: Record<string, string>;

  constructor(code: AuthErrorCode, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}
