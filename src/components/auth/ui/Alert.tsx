import type { ReactNode } from 'react';
import Icon from './Icon';

type Tone = 'error' | 'success' | 'info';

export default function Alert({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <div className={`alert alert--${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon name={tone === 'success' ? 'check' : tone === 'error' ? 'alert' : 'info'} size={20} />
      <div>{children}</div>
    </div>
  );
}
