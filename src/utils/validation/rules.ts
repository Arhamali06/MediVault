import { DOCUMENT_TYPES, MAX_DOCUMENT_SIZE } from '../../config/doctorDocuments';
import { toDateKey, todayKey } from '../dates';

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

/** Writes the dashes of a CNIC while it is typed: 34201-1234567-1. */
export function formatCnic(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 13);
  return [digits.slice(0, 5), digits.slice(5, 12), digits.slice(12)].filter(Boolean).join('-');
}

export function cnic(value: string): Rule {
  if (!value.trim()) return 'CNIC number is required';
  return /^[1-9]\d{4}-\d{7}-\d$/.test(value) ? undefined : 'Enter all 13 digits, such as 34201-1234567-1';
}

/** Nobody finishes a medical degree earlier. */
const MIN_DOCTOR_AGE = 22;

export function doctorDateOfBirth(value: string): Rule {
  const problem = dateOfBirth(value);
  if (problem) return problem;
  const latest = new Date();
  latest.setFullYear(latest.getFullYear() - MIN_DOCTOR_AGE);
  return value > toDateKey(latest) ? `Doctors must be at least ${MIN_DOCTOR_AGE} years old` : undefined;
}

export function graduationYear(value: string, born: string): Rule {
  const v = value.trim();
  if (!v) return 'Graduation year is required';
  const year = Number(v);
  if (!/^\d{4}$/.test(v) || year < 1950 || year > new Date().getFullYear()) return 'Enter a valid year, such as 2018';
  return born && year - Number(born.slice(0, 4)) < 20 ? 'This year does not fit your date of birth' : undefined;
}

export function licenseExpiry(value: string): Rule {
  if (!value) return 'License expiry date is required';
  return value < todayKey() ? 'This license has expired. Renew it first' : undefined;
}

export function documentFile(file: File | null, isRequired: boolean, label: string): Rule {
  if (!file) return isRequired ? `${label} is required` : undefined;
  if (!DOCUMENT_TYPES.includes(file.type)) return 'Use a PDF, JPG or PNG file';
  if (!file.size) return 'This file is empty';
  return file.size > MAX_DOCUMENT_SIZE ? 'The file is larger than 5 MB' : undefined;
}

export function photoFile(file: File | null): Rule {
  if (!file) return undefined;
  if (!['image/jpeg', 'image/png'].includes(file.type)) return 'Use a JPG or PNG photo';
  return file.size > MAX_DOCUMENT_SIZE ? 'The photo is larger than 5 MB' : undefined;
}

export function experience(value: string): Rule {
  const v = value.trim();
  if (!v) return 'Years of experience is required';
  return /^\d{1,2}$/.test(v) && Number(v) <= 70 ? undefined : 'Enter whole years, such as 5';
}

export const mustAccept = (checked: boolean): Rule =>
  checked ? undefined : 'You must accept the Terms and Privacy Policy to continue';
