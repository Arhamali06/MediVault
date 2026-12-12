import type { ReactNode } from 'react';
import Icon, { type IconName } from './ui/Icon';

interface StatusPanelProps { icon: IconName; title: string; children: ReactNode; actions?: ReactNode }

/** Centered confirmation block used for success and waiting states inside a card. */
export default function StatusPanel({ icon, title, children, actions }: StatusPanelProps) {
  return (
    <div className="status" role="status">
      <span className="status__icon"><Icon name={icon} size={38} /></span>
      <h2 className="status__title">{title}</h2>
      <div className="status__body">{children}</div>
      {actions && <div className="status__actions">{actions}</div>}
    </div>
  );
}
