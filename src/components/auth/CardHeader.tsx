import type { ReactNode } from 'react';

interface CardHeaderProps { title: string; subtitle: string; badge?: ReactNode; large?: boolean }

export default function CardHeader({ title, subtitle, badge, large }: CardHeaderProps) {
  return (
    <header className={large ? 'mv-card__head mv-card__head--large' : 'mv-card__head'}>
      {badge && <span className="mv-card__badge">{badge}</span>}
      <h2 className="mv-card__title">{title}</h2>
      <p className="mv-card__subtitle">{subtitle}</p>
      <span className="rule rule--center" aria-hidden="true" />
    </header>
  );
}
