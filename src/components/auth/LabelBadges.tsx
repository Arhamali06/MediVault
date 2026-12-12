import type { ReactNode } from 'react';

/** Filled badges used beside the Email / Password labels on the login form. */
export function MailLabel({ children }: { children: ReactNode }) {
  return (
    <span className="label-badge">
      <svg width="28" height="28" viewBox="0 0 30 30" aria-hidden="true">
        <rect x="1" y="4" width="28" height="22" rx="7" fill="#19c3a6" />
        <path d="m6 10 9 7 9-7" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {children}
    </span>
  );
}

export function LockLabel({ children }: { children: ReactNode }) {
  return (
    <span className="label-badge">
      <svg width="28" height="28" viewBox="0 0 30 30" aria-hidden="true">
        <path d="M9.5 13V9.5a5.5 5.5 0 0 1 11 0V13" fill="none" stroke="#0f7b6c" strokeWidth="3" strokeLinecap="round" />
        <rect x="5" y="12" width="20" height="15" rx="4.5" fill="#19c3a6" />
        <circle cx="15" cy="19" r="2" fill="#fff" />
      </svg>
      {children}
    </span>
  );
}
