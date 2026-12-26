import { useState } from 'react';
import { StatGrid, Tabs, type Tone } from '../../../components/admin/ui/Bits';
import { EmptyState } from '../../../components/doctor/ui/Bits';
import { Pagination, paginate } from '../../../components/doctor/ui/Pagination';
import { Icon } from '../../../components/patient/icons/Icon';
import type { IconName } from '../../../components/patient/icons/iconNames';
import { useAdmin } from '../../../context/AdminStore';
import { useAdminActions } from '../../../hooks/useAdminActions';
import { clearAdminNotices, markAdminNotices } from '../../../services/clinic/admin';
import type { AdminTopic } from '../../../types/clinic';
import { formatAgo } from '../../../utils/schedule';

const LOOK: Record<AdminTopic, { icon: IconName; tone: Tone; action: string }> = {
  verification: { icon: 'shk', tone: 'o', action: 'Open application' },
  user: { icon: 'user', tone: 'b', action: 'View user' },
  security: { icon: 'lock', tone: 'r', action: 'View activity' },
  platform: { icon: 'info', tone: 'g', action: 'Open Overview' },
};
const PAGE_SIZE = 8;
type Tab = 'all' | 'unread' | 'read';

export default function NotificationsPage() {
  const { notices, openModal, notify } = useAdmin();
  const { openNotice } = useAdminActions();
  const [tab, setTab] = useState<Tab>('all');
  const [page, setPage] = useState(1);
  const unread = notices.filter((item) => !item.read);
  const read = notices.filter((item) => item.read);
  const shown = tab === 'all' ? notices : tab === 'unread' ? unread : read;
  const { current, rows } = paginate(shown, page, PAGE_SIZE);

  return (
    <>
      <StatGrid
        stats={[
          { icon: 'bellp', tone: 'g', value: notices.length, label: 'All Notifications' },
          { icon: 'mail', tone: 'o', value: unread.length, label: 'Unread' },
          { icon: 'check', tone: 'b', value: read.length, label: 'Read' },
        ]}
      />
      <div className="a-bar">
        <Tabs<Tab>
          label="Notifications"
          value={tab}
          onChange={(next) => {
            setTab(next);
            setPage(1);
          }}
          tabs={[
            { value: 'all', label: 'All', count: notices.length },
            { value: 'unread', label: 'Unread', count: unread.length },
            { value: 'read', label: 'Read', count: read.length },
          ]}
        />
        <div>
          <button
            type="button"
            className="d-yes"
            disabled={!unread.length}
            onClick={() => {
              markAdminNotices(true);
              notify('All notifications were marked as read.');
            }}
          >
            <Icon name="check" /> Mark all as read
          </button>
          <button
            type="button"
            className="d-plain"
            disabled={!read.length}
            onClick={() =>
              openModal({
                kind: 'confirm',
                title: 'Clear read notifications?',
                message: `${read.length} read notification${read.length === 1 ? ' is' : 's are'} removed. System Activity keeps the events.`,
                confirmLabel: 'Clear',
                danger: true,
                onConfirm: () => {
                  clearAdminNotices(read.map((item) => item.id));
                  notify('Read notifications were cleared.');
                },
              })
            }
          >
            <Icon name="trash" /> Clear read
          </button>
        </div>
      </div>
      <section className="card d-pad">
        {rows.length ? (
          <ul className="a-notices">
            {rows.map((item) => {
              const { icon, tone, action } = LOOK[item.topic];
              return (
                <li key={item.id} className={item.read ? undefined : 'unread'}>
                  <span className={`ic a-ic ${tone}`}>
                    <Icon name={icon} />
                  </span>
                  <div>
                    <b>
                      {item.title}
                      {!item.read && <span className="a-new">New</span>}
                    </b>
                    <p>{item.text}</p>
                    <small>{formatAgo(item.createdAt)}</small>
                  </div>
                  <div className="a-notice-actions">
                    <button type="button" className="d-view" onClick={() => openNotice(item)}>
                      {action}
                    </button>
                    <button
                      type="button"
                      className="d-plain"
                      onClick={() => markAdminNotices(!item.read, item.id)}
                    >
                      {item.read ? 'Mark as unread' : 'Mark as read'}
                    </button>
                    <button
                      type="button"
                      className="d-more"
                      aria-label={`Clear notification: ${item.title}`}
                      onClick={() => {
                        clearAdminNotices([item.id]);
                        notify('Notification cleared.');
                      }}
                    >
                      <Icon name="close" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            text={tab === 'unread' ? 'You have read everything.' : 'No notifications here.'}
          />
        )}
        <Pagination
          page={current}
          pageSize={PAGE_SIZE}
          total={shown.length}
          noun="notifications"
          onChange={setPage}
        />
      </section>
    </>
  );
}
