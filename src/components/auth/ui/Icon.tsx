import type { ReactNode } from 'react';

export type IconName =
  | 'user' | 'mail' | 'phone' | 'calendar' | 'gender' | 'drop' | 'pin' | 'lock' | 'stethoscope'
  | 'idCard' | 'cap' | 'bag' | 'building' | 'eye' | 'eyeOff' | 'chevron' | 'userPlus' | 'info'
  | 'arrowRight' | 'arrowLeft' | 'check' | 'people' | 'doctor' | 'clock' | 'alert' | 'sun' | 'moon'
  | 'file' | 'upload' | 'close' | 'camera';

const PATHS: Record<IconName, ReactNode> = {
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6z" /></>,
  mail: <><rect x="2.5" y="5" width="19" height="14" rx="3" /><path d="m5 8 7 5 7-5" /></>,
  phone: <path d="M6.6 3h3l1.4 4-2 1.4a12 12 0 0 0 5.6 5.6l1.4-2 4 1.4v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.6 5.2 2 2 0 0 1 6.6 3z" />,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  gender: <><circle cx="10" cy="14" r="5" /><path d="M14 10l6-6m-4 0h4v4" /></>,
  drop: <path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" />,
  pin: <><path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="3" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  stethoscope: <><path d="M6 3v6a4 4 0 0 0 8 0V3M10 13v2a4 4 0 0 0 8 0v-1" /><circle cx="18" cy="12" r="2" /></>,
  idCard: <><rect x="2.5" y="5" width="19" height="14" rx="3" /><circle cx="8.5" cy="11" r="2" /><path d="M13 10h5M13 14h5M5.5 16c.5-2 5-2 6 0" /></>,
  cap: <><path d="m2 9 10-5 10 5-10 5z" /><path d="M6 11.5V16c3 2.5 9 2.5 12 0v-4.5" /></>,
  bag: <><rect x="3" y="7" width="18" height="13" rx="3" /><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 13h18" /></>,
  building: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 8h2M13 8h2M9 12h2M13 12h2M10 21v-4h4v4" /></>,
  eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /><path d="M4 20 20 4" /></>,
  chevron: <path d="m6 9 6 6 6-6" />,
  userPlus: <><circle cx="9" cy="8" r="4" /><path d="M2 21c0-4 3-6 7-6s7 2 7 6M19 8v6m-3-3h6" /></>,
  info: <><circle cx="12" cy="12" r="10" /><path d="M12 11v6M12 7.5v.5" /></>,
  arrowRight: <path d="M4 12h15m-5-6 6 6-6 6" />,
  arrowLeft: <path d="M20 12H5m6-6-6 6 6 6" />,
  check: <path d="m4 12.5 5 5L20 6.5" />,
  people: <><circle cx="9" cy="8" r="3.6" /><path d="M2.5 20c0-3.8 2.9-6 6.5-6s6.5 2.2 6.5 6z" /><path d="M16.5 5.5a3 3 0 0 1 0 5.6M18 14.2c2.4.6 3.9 2.4 3.9 5.8" /></>,
  doctor: <><circle cx="12" cy="7" r="4" /><path d="M5 21v-3a5 5 0 0 1 14 0v3M9 15l3 4 3-4" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" /></>,
  moon: <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" />,
  file: <><path d="M6 2.5h8l5 5V21a.5.5 0 0 1-.5.5h-12A1.5 1.5 0 0 1 5 20V4a1.5 1.5 0 0 1 1-1.5z" /><path d="M14 2.5V8h5M9 13h6M9 17h4" /></>,
  upload: <path d="M12 16V4m-5 5 5-5 5 5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  camera: <><path d="M3 9a2 2 0 0 1 2-2h2.5L9 4.5h6L16.5 7H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><circle cx="12" cy="13" r="3.5" /></>,
  alert: <><circle cx="12" cy="12" r="10" /><path d="M12 7v6M12 16.5v.5" /></>,
};

interface IconProps { name: IconName; size?: number; className?: string }

/** Outline icon that inherits `currentColor`. Decorative by default (aria-hidden). */
export default function Icon({ name, size = 20, className }: IconProps) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}
