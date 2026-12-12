import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AppRoute } from '../../../config/patientNavigation';
import { useApp } from '../../../context/AppStore';
import { Icon } from '../icons/Icon';
import { PATIENT_ROUTES } from '../../../routes/paths';

interface HeaderProps {
  route: AppRoute;
  onMenuClick: () => void;
}

export function Header({ route, onMenuClick }: HeaderProps) {
  const navigate = useNavigate();
  const {
    records,
    doctors,
    profile,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    openModal,
  } = useApp();
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { label, lead, subtitle, searchPlaceholder } = route;
  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    return [
      ...records
        .filter((record) =>
          `${record.title} ${record.provider} ${record.category}`.toLowerCase().includes(term),
        )
        .slice(0, 4)
        .map((record) => ({
          type: 'record' as const,
          id: record.id,
          label: record.title,
          meta: record.provider,
        })),
      ...doctors
        .filter((doctor) =>
          `${doctor.name} ${doctor.specialty} ${doctor.hospital}`.toLowerCase().includes(term),
        )
        .slice(0, 4)
        .map((doctor) => ({
          type: 'doctor' as const,
          id: doctor.id,
          label: doctor.name,
          meta: doctor.specialty,
        })),
    ].slice(0, 6);
  }, [query, records, doctors]);
  const initials = profile.fullName
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const selectSearchResult = (result: (typeof matches)[number]) => {
    setSearchOpen(false);
    if (result.type === 'record') {
      navigate(PATIENT_ROUTES.records);
      openModal({ kind: 'record', id: result.id });
    } else {
      navigate(`${PATIENT_ROUTES.doctors}?q=${encodeURIComponent(query)}`);
      openModal({ kind: 'doctor', id: result.id });
    }
  };

  return (
    <header className="top">
      <button className="menu-btn" type="button" aria-label="Open menu" onClick={onMenuClick}>
        <Icon name="menu" />
      </button>

      <div className="ttl">
        Dashboard
        <h1>{label}</h1>
        {(lead || subtitle) && (
          <p className={lead ? 'sub2' : undefined}>
            {lead && <b>{lead}</b>}
            {subtitle}
          </p>
        )}
      </div>

      <label className="search">
        <Icon name="search" />
        <input
          aria-label={searchPlaceholder}
          placeholder={searchPlaceholder}
          value={query}
          onFocus={() => setSearchOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setSearchOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              const first = matches[0];
              if (first) selectSearchResult(first);
              else if (query.trim()) navigate(`${PATIENT_ROUTES.doctors}?q=${encodeURIComponent(query)}`);
            }
            if (event.key === 'Escape') setSearchOpen(false);
          }}
        />
        {searchOpen && query.trim() && (
          <div className="search-popover">
            {matches.length ? (
              matches.map((result) => (
                <button
                  type="button"
                  key={`${result.type}-${result.id}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectSearchResult(result)}
                >
                  <Icon name={result.type === 'record' ? 'file' : 'user'} />
                  <span>
                    <b>{result.label}</b>
                    <small>{result.meta}</small>
                  </span>
                </button>
              ))
            ) : (
              <p>No matching doctors or records.</p>
            )}
          </div>
        )}
      </label>

      <div className="notification-wrap">
        <button
          className="bell"
          type="button"
          aria-label="Notifications"
          aria-expanded={notificationsOpen}
          onClick={() => setNotificationsOpen((open) => !open)}
        >
          <Icon name="bellp" />
          {notifications.some((item) => !item.read) && <i className="notification-dot" />}
        </button>
        {notificationsOpen && (
          <div className="notifications-panel">
            <div className="notifications-head">
              <b>Notifications</b>
              <button type="button" onClick={markAllNotificationsRead}>
                Mark all read
              </button>
            </div>
            {notifications.length ? (
              notifications.slice(0, 8).map((notification) => (
                <button
                  type="button"
                  className={notification.read ? 'notification-item read' : 'notification-item'}
                  key={notification.id}
                  onClick={() => markNotificationRead(notification.id)}
                >
                  <span>{notification.text}</span>
                  <small>{new Date(notification.createdAt).toLocaleString()}</small>
                </button>
              ))
            ) : (
              <p className="notification-empty">No notifications yet.</p>
            )}
          </div>
        )}
      </div>

      <div className="user">
        <div className="av">{initials}</div>
        <div>
          <b>{profile.displayName || profile.fullName}</b>
          <small>Patient</small>
        </div>
        <Icon name="left" style={{ width: 14, marginLeft: 12, transform: 'rotate(-90deg)' }} />
      </div>
    </header>
  );
}
