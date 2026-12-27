import { DOCUMENTS, requiredDocuments } from '../../config/doctorDocuments';
import type { DocumentKind } from '../../types/clinic';
import type { CorrectionValues, DocumentValues, DoctorValues, FormErrors, ForgotPasswordValues, LoginValues, PatientValues } from '../../types/auth';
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

/** Checks every document, and that one file is not handed in twice. */
function documents(v: DocumentValues, needed: DocumentKind[]): Record<string, rule.Rule> {
  const seen = new Map<string, DocumentKind>();
  return Object.fromEntries(
    DOCUMENTS.map(({ kind, field }) => {
      const file = v[field];
      const problem = rule.documentFile(file, needed.includes(kind), kind);
      if (problem || !file) return [field, problem];
      const key = `${file.name}|${file.size}|${file.lastModified}`;
      const other = seen.get(key);
      if (!other) seen.set(key, kind);
      return [field, other && `You already added this file as ${other}`];
    }),
  );
}

/** More years of work than years since the degree cannot be right. */
const experience = (v: DoctorValues): rule.Rule =>
  rule.experience(v.experience) ??
  (/^\d{4}$/.test(v.graduationYear.trim()) && Number(v.experience) > new Date().getFullYear() - Number(v.graduationYear)
    ? 'This is more than the years since you graduated'
    : undefined);

export const validateDoctor = (v: DoctorValues): FormErrors<DoctorValues> =>
  compact({
    fullName: rule.fullName(v.fullName),
    email: rule.email(v.email),
    phone: rule.phone(v.phone),
    cnic: rule.cnic(v.cnic),
    dateOfBirth: rule.doctorDateOfBirth(v.dateOfBirth),
    gender: rule.required(v.gender, 'Gender'),
    city: rule.required(v.city, 'City'),
    photo: rule.photoFile(v.photo),
    licenseExpiry: rule.licenseExpiry(v.licenseExpiry),
    college: rule.required(v.college, 'Medical college'),
    graduationYear: rule.graduationYear(v.graduationYear, v.dateOfBirth),
    ...documents(v, requiredDocuments(v.specialization)),
    specialization: rule.required(v.specialization, 'Specialization'),
    licenseNumber: rule.licenseNumber(v.licenseNumber),
    qualifications: rule.required(v.qualifications, 'Qualifications'),
    experience: experience(v),
    password: rule.password(v.password),
    confirmPassword: rule.confirmPassword(v.password, v.confirmPassword),
    acceptTerms: rule.mustAccept(v.acceptTerms),
  });

/** The rules for exactly the documents an administrator asked for again. */
export const correctionValidator = (needed: DocumentKind[]) => (v: CorrectionValues): FormErrors<CorrectionValues> =>
  compact({
    ...documents(v, needed),
    ...(needed.includes('CNIC front') && { cnic: rule.cnic(v.cnic) }),
    ...(needed.includes('Medical license') && {
      licenseNumber: rule.licenseNumber(v.licenseNumber),
      licenseExpiry: rule.licenseExpiry(v.licenseExpiry),
    }),
  });
