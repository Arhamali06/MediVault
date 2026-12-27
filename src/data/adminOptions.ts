import type { IconName } from '../components/patient/icons/iconNames';
import type { AuditKind } from '../types/clinic';

export const AUDIT_CATEGORIES = [
  'User Activities',
  'Doctor Verification',
  'Account Management',
  'Appointment Activities',
  'Record Sharing Events',
] as const;
export type AuditCategory = (typeof AUDIT_CATEGORIES)[number];

const [USER, VERIFICATION, ACCOUNT, APPOINTMENT, SHARING] = AUDIT_CATEGORIES;

/** Name, group and look of every kind of line in the audit log. */
export const AUDIT_KINDS: Record<
  AuditKind,
  { title: string; category: AuditCategory; icon: IconName; tone: 'g' | 'b' | 'v' | 'o' | 'r' }
> = {
  'patient-registered': { title: 'Patient Registered', category: USER, icon: 'user', tone: 'b' },
  'doctor-registered': { title: 'Doctor Registered', category: USER, icon: 'steth', tone: 'b' },
  'review-started': { title: 'Review Started', category: VERIFICATION, icon: 'eye', tone: 'o' },
  'doctor-approved': { title: 'Doctor Approved', category: VERIFICATION, icon: 'okc', tone: 'g' },
  'doctor-rejected': { title: 'Doctor Rejected', category: VERIFICATION, icon: 'ban', tone: 'r' },
  'review-reopened': { title: 'Review Reopened', category: VERIFICATION, icon: 'hist', tone: 'o' },
  'changes-requested': {
    title: 'Changes Requested',
    category: VERIFICATION,
    icon: 'pen',
    tone: 'o',
  },
  'documents-updated': {
    title: 'Documents Updated',
    category: VERIFICATION,
    icon: 'file',
    tone: 'b',
  },
  'account-suspended': { title: 'Account Suspended', category: ACCOUNT, icon: 'ban', tone: 'r' },
  'account-reactivated': {
    title: 'Account Reactivated',
    category: ACCOUNT,
    icon: 'okc',
    tone: 'g',
  },
  'account-edited': { title: 'Account Edited', category: ACCOUNT, icon: 'pen', tone: 'b' },
  'sign-in-blocked': { title: 'Sign-in Blocked', category: ACCOUNT, icon: 'lock', tone: 'r' },
  'appointment-requested': {
    title: 'Appointment Created',
    category: APPOINTMENT,
    icon: 'cal',
    tone: 'v',
  },
  'appointment-accepted': {
    title: 'Appointment Accepted',
    category: APPOINTMENT,
    icon: 'cal',
    tone: 'g',
  },
  'appointment-moved': {
    title: 'Appointment Rescheduled',
    category: APPOINTMENT,
    icon: 'clock',
    tone: 'b',
  },
  'appointment-rejected': {
    title: 'Appointment Rejected',
    category: APPOINTMENT,
    icon: 'cal',
    tone: 'r',
  },
  'appointment-cancelled': {
    title: 'Appointment Cancelled',
    category: APPOINTMENT,
    icon: 'cal',
    tone: 'r',
  },
  'appointment-completed': {
    title: 'Appointment Closed',
    category: APPOINTMENT,
    icon: 'cal',
    tone: 'b',
  },
  'access-requested': {
    title: 'Record Access Requested',
    category: SHARING,
    icon: 'folder',
    tone: 'o',
  },
  'access-granted': {
    title: 'Record Access Granted',
    category: SHARING,
    icon: 'share',
    tone: 'g',
  },
  'access-declined': {
    title: 'Record Access Declined',
    category: SHARING,
    icon: 'folder',
    tone: 'r',
  },
  'access-ended': { title: 'Record Access Ended', category: SHARING, icon: 'lock', tone: 'r' },
};

/** Chart colours, checked for contrast and colour blindness. A thing keeps its colour everywhere.
 * The dark theme (styles/dark.css) sets its own through the variables. */
export const CHART = {
  green: 'var(--chart-green, #1a8f7a)',
  blue: 'var(--chart-blue, #2f7de1)',
  violet: 'var(--chart-violet, #8b5cd6)',
  red: 'var(--chart-red, #e5484d)',
  orange: 'var(--chart-orange, #d98a1f)',
  gray: 'var(--chart-gray, #8a9a97)',
} as const;
