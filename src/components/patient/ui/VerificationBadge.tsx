import type { Verification } from '../../../types/clinic';
import { Icon } from '../icons/Icon';

const TEXT: Record<Verification, string> = {
  Verified: 'Verified',
  Pending: 'Verification pending',
  Rejected: 'Not verified',
};

/** Verification status of a doctor, as decided by an Admin. The same badge in both dashboards. */
export function VerificationBadge({ status }: { status: Verification }) {
  return (
    <span className={`verification ${status.toLowerCase()}`}>
      <Icon name={status === 'Verified' ? 'seal' : status === 'Pending' ? 'hg' : 'x'} />
      {TEXT[status]}
    </span>
  );
}
