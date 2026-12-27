import type { CheckId, DocumentKind, DoctorApplication } from '../types/clinic';

/** The documents a doctor hands in, used by the sign-up form, the correction form and the Admin. */

export type DocumentField =
  'cnicFront' | 'cnicBack' | 'licenseFile' | 'degreeFile' | 'specializationFile' | 'experienceFile';

export const DOCUMENTS: readonly { kind: DocumentKind; field: DocumentField }[] = [
  { kind: 'CNIC front', field: 'cnicFront' },
  { kind: 'CNIC back', field: 'cnicBack' },
  { kind: 'Medical license', field: 'licenseFile' },
  { kind: 'Degree certificate', field: 'degreeFile' },
  { kind: 'Specialization certificate', field: 'specializationFile' },
  { kind: 'Experience letter', field: 'experienceFile' },
];

export const DOCUMENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
export const MAX_DOCUMENT_SIZE = 5 * 1024 * 1024;

const GENERAL = ['General Medicine', 'General Physician'];

/** Accepts the field of the form ("Cardiology") and the title everywhere else ("Cardiologist"). */
export const requiredDocuments = (specialty: string): DocumentKind[] => [
  'CNIC front',
  'CNIC back',
  'Medical license',
  'Degree certificate',
  ...(specialty && !GENERAL.includes(specialty)
    ? (['Specialization certificate'] as DocumentKind[])
    : []),
];

export const missingDocuments = (
  specialty: string,
  { documents }: Pick<DoctorApplication, 'documents'>,
): DocumentKind[] =>
  requiredDocuments(specialty).filter((kind) => !documents.some((item) => item.kind === kind));

/** What an Admin confirms before a doctor can be approved. */
export const CHECKS: readonly { id: CheckId; text: string }[] = [
  { id: 'identity', text: 'Name and CNIC number match the CNIC' },
  { id: 'license', text: 'PMDC number and expiry date match the license' },
  { id: 'degree', text: 'Degree and certificates are readable and in this name' },
  { id: 'register', text: 'Found with this number in the PMDC doctor register' },
];
