import type { DoctorValues, FormErrors, ForgotPasswordValues, LoginValues, PatientValues } from '../../types/auth';
import * as rule from './rules';

/** Removes keys whose rule passed so the result only holds real errors. */
function compact<T>(entries: Record<string, rule.Rule>): FormErrors<T> {
  const out: Record<string, string> = {};
  Object.entries(entries).forEach(([k, v]) => { if (v) out[k] = v; });
  return out as FormErrors<T>;
}

export const validateLogin = (v: LoginValues): FormErrors<LoginValues> =>
  compact({
    email: rule.email(v.email),
    password: v.password ? undefined : 'Password is required',
  });

export const validateForgotPassword = (v: ForgotPasswordValues): FormErrors<ForgotPasswordValues> =>
  compact({ email: rule.email(v.email) });

export const validatePatient = (v: PatientValues): FormErrors<PatientValues> =>
  compact({
    fullName: rule.fullName(v.fullName),
    email: rule.email(v.email),
    phone: rule.phone(v.phone),
    dateOfBirth: rule.dateOfBirth(v.dateOfBirth),
    gender: rule.required(v.gender, 'Gender'),
    password: rule.password(v.password),
    confirmPassword: rule.confirmPassword(v.password, v.confirmPassword),
    acceptTerms: rule.mustAccept(v.acceptTerms),
  });

export const validateDoctor = (v: DoctorValues): FormErrors<DoctorValues> =>
  compact({
    fullName: rule.fullName(v.fullName),
    email: rule.email(v.email),
    phone: rule.phone(v.phone),
    specialization: rule.required(v.specialization, 'Specialization'),
    licenseNumber: rule.licenseNumber(v.licenseNumber),
    qualifications: rule.required(v.qualifications, 'Qualifications'),
    experience: rule.required(v.experience, 'Years of experience'),
    password: rule.password(v.password),
    confirmPassword: rule.confirmPassword(v.password, v.confirmPassword),
    acceptTerms: rule.mustAccept(v.acceptTerms),
  });
