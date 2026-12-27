import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { AdminRoute } from '../../../config/adminNavigation';
import { useAdmin, type AdminModal } from '../../../context/AdminStore';
import { useAdminActions } from '../../../hooks/useAdminActions';
import { ADMIN_ROUTES } from '../../../routes/paths';
import { markAdminNotices } from '../../../services/clinic/admin';
import type { AdminUser } from '../../../types/admin';
import { formatAgo, formatDay } from '../../../utils/schedule';
import { Icon } from '../../patient/icons/Icon';
import { HeaderLogo } from '../../patient/layout/HeaderLogo';
import { AdminPhoto } from '../ui/AdminPhoto';
import { UserAvatar } from '../ui/Bits';

type Panel = 'search' | 'notifications' | 'user';

interface Result {
  key: string;
  user?: AdminUser;
  label: string;
  meta: string;
  path: string;
  modal: AdminModal;
}

export function AdminHeader(props: { route: AdminRoute; onMenuClick: () => void }) {
  const { route } = props;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { users, visits, notices, profile, openModal } = useAdmin();
  const { openNotice, requestLogout } = useAdminActions();
  const [query, setQuery] = useState('');
  const [panel, setPanel] = useState<Panel | null>(null);
  const unread = notices.filter((item) => !item.read).length;

  useEffect(() => {
    setPanel(null);
    setQuery('');
  }, [pathname]);

  // Close the open panel on Escape or on a press anywhere outside it.
  useEffect(() => {
    if (!panel) return;
    const onPointerDown = (event: PointerEvent) => {
      const inside =
        event.target instanceof Element && event.target.closest(`[data-panel="${panel}"]`);
      if (!inside) setPanel(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPanel(null);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [panel]);

  const toggle = (name: Panel) => setPanel((current) => (current === name ? null : name));
  const term = query.trim().toLowerCase();

  const results = useMemo<Result[]>(() => {
    if (!term) return [];
    const people = users
      .filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(term))
      // Doctors first: there are few of them, and they are what an Admin looks for most.
      .sort((a, b) => a.role.localeCompare(b.role))
      .slice(0, 5)
      .map<Result>((user) => ({
        key: user.id,
        user,
        label: user.name,
        meta: `${user.role} • ${user.email}`,
        path: user.role === 'Doctor' ? ADMIN_ROUTES.doctors : ADMIN_ROUTES.patients,
        modal: { kind: 'user', id: user.id },
      }));
    const booked = visits
      .filter((visit) =>
        `${visit.code} ${visit.patientName} ${visit.doctorName}`.toLowerCase().includes(term),
      )
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 8 - people.length)
      .map<Result>((visit) => ({
        key: visit.id,
        label: `${visit.patientName} with ${visit.doctorName}`,
        meta: `${visit.code} • ${formatDay(visit.date)} • ${visit.status}`,
        path: ADMIN_ROUTES.appointments,
        modal: { kind: 'visit', id: visit.id },
      }));
    return [...people, ...booked];
  }, [term, users, visits]);

  const select = (result: Result) => {
    setPanel(null);
    setQuery('');
    navigate(result.path);
    openModal(result.modal);
  };

  return (
    <header className={route.title ? 'top' : 'top d-top-wide'}>
      <button className="menu-btn" type="button" aria-label="Open menu" onClick={props.onMenuClick}>
        <Icon name="menu" />
      </button>
      <HeaderLogo home={ADMIN_ROUTES.home} />

      {route.title && (
        <div className="ttl">
          Dashboard
          <h1>{route.title}</h1>
          <p>{route.subtitle}</p>
        </div>
      )}

      <label className="search" data-panel="search">
        <Icon name="search" />
        <input
          aria-label="Search users, doctors, or appointments"
          placeholder={
            route.title ? 'Search MediVault...' : 'Search users, doctors, or appointments...'
          }
          value={query}
          onFocus={() => setPanel('search')}
          onChange={(event) => {
            setQuery(event.target.value);
            setPanel('search');
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && results[0]) select(results[0]);
          }}
        />
        {panel === 'search' && term && (
          <div className="search-popover">
            {results.map((result) => (
              <button
                type="button"
                key={result.key}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(result)}
              >
                {result.user ? <UserAvatar user={result.user} size={32} /> : <Icon name="cal" />}
                <span>
                  <b>{result.label}</b>
                  <small>{result.meta}</small>
                </span>
              </button>
            ))}
            {!results.length && <p>No matching users, doctors or appointments.</p>}
          </div>
        )}
      </label>

      <div className="notification-wrap" data-panel="notifications">
        <button
          className="bell"
          type="button"
          aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
          aria-expanded={panel === 'notifications'}
          onClick={() => toggle('notifications')}
        >
          <Icon name="bellp" />
          {unread > 0 && <i className="d-badge">{unread > 9 ? '9+' : unread}</i>}
        </button>
        {panel === 'notifications' && (
          <div className="notifications-panel">
            <div className="notifications-head">
              <b>Notifications</b>
              <button type="button" onClick={() => markAdminNotices(true)}>
                Mark all read
              </button>
            </div>
            {notices.slice(0, 5).map((item) => (
              <button
                type="button"
                className={item.read ? 'notification-item read' : 'notification-item'}
                key={item.id}
                onClick={() => {
                  setPanel(null);
                  openNotice(item);
                }}
              >
                <b>{item.title}</b>
                <span>{item.text}</span>
                <small>{formatAgo(item.createdAt)}</small>
              </button>
            ))}
            {!notices.length && <p className="notification-empty">No notifications yet.</p>}
            <button
              type="button"
              className="notification-item a-all"
              onClick={() => {
                setPanel(null);
                navigate(ADMIN_ROUTES.notifications);
              }}
            >
              View all notifications
            </button>
          </div>
        )}
      </div>

      <div className="user-wrap" data-panel="user">
        <button
          className="user"
          type="button"
          aria-label="Account menu"
          aria-expanded={panel === 'user'}
          onClick={() => toggle('user')}
        >
          <AdminPhoto />
          <span className="user-name">
            <b>{profile.name}</b>
            <small>Administrator</small>
          </span>
          <Icon name="down" style={{ width: 16, marginLeft: 8 }} />
        </button>
        {panel === 'user' && (
          <div className="user-menu">
            <button
              type="button"
              onClick={() => {
                setPanel(null);
                navigate(ADMIN_ROUTES.settings);
              }}
            >
              <Icon name="gear" /> Settings
            </button>
            <button
              type="button"
              onClick={() => {
                setPanel(null);
                requestLogout();
              }}
            >
              <Icon name="out" /> Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
