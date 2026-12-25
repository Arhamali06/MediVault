import type { Activity } from '../../../types/doctor';
import { formatAgo } from '../../../utils/schedule';
import { Icon } from '../../patient/icons/Icon';
import type { IconName } from '../../patient/icons/iconNames';

const LOOK: Record<Activity['kind'], { icon: IconName; tone: string }> = {
  record: { icon: 'file', tone: 'b' },
  appointment: { icon: 'cal', tone: 'b' },
  access: { icon: 'shk', tone: 'g' },
  patient: { icon: 'user', tone: 'b' },
};

export function ActivityList({ items }: { items: Activity[] }) {
  if (!items.length) return <p className="empty">No activity yet.</p>;
  return (
    <ul className="d-activity">
      {items.map((item) => (
        <li key={item.id}>
          <span className={`ic ${LOOK[item.kind].tone}`}>
            <Icon name={LOOK[item.kind].icon} />
          </span>
          <span>
            <b>{item.title}</b>
            <small>
              {item.detail} • {formatAgo(item.at)}
            </small>
          </span>
        </li>
      ))}
    </ul>
  );
}
