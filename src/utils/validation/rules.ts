/** Single-field rules. Each returns an error message, or `undefined` when valid. */
export type Rule = string | undefined;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const required = (value: string, label: string): Rule =>
  value.trim() ? undefined : `${label} is required`;

export function email(value: string): Rule {
  if (!value.trim()) return 'Email address is required';
  return EMAIL_RE.test(value.trim()) ? undefined : 'Enter a valid email address';
}

export function fullName(value: string): Rule {
  const v = value.trim();
  if (!v) return 'Full name is required';
  if (v.length < 2) return 'Full name must be at least 2 characters';
  return /^[\p{L}][\p{L}\s.'-]*$/u.test(v) ? undefined : 'Full name can only contain letters and spaces';
}

export function phone(value: string): Rule {
  if (!value.trim()) return 'Phone number is required';
  if (!/^\+?[\d\s()-]+$/.test(value.trim())) return 'Phone number can only contain digits, spaces and +';
  const digits = value.replace(/\D/g, '').length;
  return digits >= 10 && digits <= 15 ? undefined : 'Enter a valid phone number (10–15 digits)';
}

export function password(value: string): Rule {
  if (!value) return 'Password is required';
  if (value.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Use at least one letter and one number';
  return undefined;
}

export function confirmPassword(pw: string, confirmation: string): Rule {
  if (!confirmation) return 'Please confirm your password';
  return pw === confirmation ? undefined : 'Passwords do not match';
}

export function dateOfBirth(value: string): Rule {
  if (!value) return 'Date of birth is required';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Enter a valid date';
  if (date.getTime() > Date.now()) return 'Date of birth cannot be in the future';
  const years = (Date.now() - date.getTime()) / (365.25 * 24 * 3600 * 1000);
  return years > 120 ? 'Enter a valid date of birth' : undefined;
}

export function licenseNumber(value: string): Rule {
  const v = value.trim();
  if (!v) return 'License number is required';
  return /^[A-Za-z0-9][A-Za-z0-9\s/-]{3,29}$/.test(v) ? undefined : 'Enter a valid license number (4–30 characters)';
}

export function experience(value: string): Rule {
  const v = value.trim();
  if (!v) return 'Years of experience is required';
  return /^\d{1,2}$/.test(v) && Number(v) <= 70 ? undefined : 'Enter whole years, such as 5';
}

export const mustAccept = (checked: boolean): Rule =>
  checked ? undefined : 'You must accept the Terms and Privacy Policy to continue';
