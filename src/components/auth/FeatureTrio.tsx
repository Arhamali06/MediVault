import type { ReactNode } from 'react';

export interface Feature { icon: ReactNode; label: string }

/** Three icon + label columns separated by dividers (top of the login and role-selection cards). */
export default function FeatureTrio({ items }: { items: readonly Feature[] }) {
  return (
    <ul className="trio">
      {items.map((f) => (
        <li key={f.label}>
          <span className="trio__icon">{f.icon}</span>
          {f.label}
        </li>
      ))}
    </ul>
  );
}
