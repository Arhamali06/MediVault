import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { AppRoute } from '../../../config/patientNavigation';
import { useApp } from '../../../context/AppStore';
import { useLogoutRequest } from '../../../hooks/useLogoutRequest';
import { Icon } from '../icons/Icon';
import { HeaderLogo } from './HeaderLogo';
import { PATIENT_ROUTES } from '../../../routes/paths';
import { MEDICAL_HISTORY } from '../../../utils/careStatus';
import { showDay } from '../../../utils/dates';
import { getInitials } from '../../../utils/initials';

interface HeaderProps {
  route: AppRoute;
  onMenuClick: () => void;
}

type Panel = 'search' | 'notifications' | 'user';

export function Header({ route, onMenuClick }: HeaderProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const {
    records,
    doctors,
    shares,
    profile,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    openModal,
  } = useApp();
  const requestLogout = useLogoutRequest();
  const [query, setQuery] = useState('');
  const [panel, setPanel] = useState<Panel | null>(null);
  const { label, lead, subtitle, searchPlaceholder } = route;
  const unread = notifications.filter((item) => !item.read).length;
  const onSharedPage = route.path === PATIENT_ROUTES.shared;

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

  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    const titleOf = (id: string) =>
      id === MEDICAL_HISTORY
        ? 'Medical History'
        : (records.find((record) => record.id === id)?.title ?? '');
    return [
      ...(onSharedPage ? shares : [])
        .filter((share) =>
          `${share.doctorName} ${share.specialty} ${share.hospital} ${share.permission} ${share.recordIds.map(titleOf).join(' ')}`
            .toLowerCase()
            .includes(term),
        )
        .slice(0, 4)
        .map((share) => ({
          type: 'share' as const,
          id: share.id,
          label: `Shared with ${share.doctorName}`,
          meta: share.recordIds.map(titleOf).filter(Boolean).join(', ') || share.permission,
        })),
      ...records
        .filter((record) =>
          `${record.title} ${record.provider} ${record.category} ${showDay(record.recordDate)} ${record.description}`
            .toLowerCase()
            .includes(term),
        )
        .slice(0, 4)
        .map((record) => ({
          type: 'record' as const,
          id: record.id,
          label: record.title,
          meta: record.provider,
        })),
      ...doctors
        .filter(
          (doctor) =>
            doctor.listed &&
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
  }, [query, records, doctors, shares, onSharedPage]);

  const selectSearchResult = (result: (typeof matches)[number]) => {
    setPanel(null);
    if (result.type === 'share') {
      navigate(`${PATIENT_ROUTES.shared}?share=${encodeURIComponent(result.id)}`);
    } else if (result.type === 'record') {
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
      <HeaderLogo home={PATIENT_ROUTES.home} />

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

      <label className="search" data-panel="search">
        <Icon name="search" />
        <input
          aria-label={searchPlaceholder}
          placeholder={searchPlaceholder}
          value={query}
          onFocus={() => setPanel('search')}
          onChange={(event) => {
            setQuery(event.target.value);
            setPanel('search');
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              const first = matches[0];
              if (first) selectSearchResult(first);
              else if (query.trim())
                navigate(`${PATIENT_ROUTES.doctors}?q=${encodeURIComponent(query)}`);
            }
          }}
        />
        {panel === 'search' && query.trim() && (
          <div className="search-popover">
            {matches.length ? (
              matches.map((result) => (
                <button
                  type="button"
                  key={`${result.type}-${result.id}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectSearchResult(result)}
                >
                  <Icon
                    name={
                      result.type === 'record' ? 'file' : result.type === 'share' ? 'share' : 'user'
                    }
                  />
                  <span>
                    <b>{result.label}</b>
                    <small>{result.meta}</small>
                  </span>
                </button>
              ))
            ) : (
              <p>
                {onSharedPage
                  ? 'No matching shares, doctors or records.'
                  : 'No matching doctors or records.'}
              </p>
            )}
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
                  onClick={() => {
                    markNotificationRead(notification.id);
                    if (!notification.requestId) return;
                    setPanel(null);
                    navigate(`${PATIENT_ROUTES.shared}?tab=requests`);
                  }}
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

      <div className="user-wrap" data-panel="user">
        <button
          className="user"
          type="button"
          aria-label="Account menu"
          aria-expanded={panel === 'user'}
          onClick={() => toggle('user')}
        >
          <span className="av">{getInitials(profile.fullName)}</span>
          <span className="user-name">
            <b>{profile.displayName || profile.fullName}</b>
            <small>Patient</small>
          </span>
          <Icon name="left" style={{ width: 14, marginLeft: 12, transform: 'rotate(-90deg)' }} />
        </button>
        {panel === 'user' && (
          <div className="user-menu">
            <button
              type="button"
              onClick={() => {
                setPanel(null);
                navigate(PATIENT_ROUTES.settings);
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
