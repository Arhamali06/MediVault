import { NavLink } from 'react-router-dom';
import { images } from '../../../assets';
import { ADMIN_ACCOUNT, ADMIN_MENU, type AdminRoute } from '../../../config/adminNavigation';
import { useAdmin } from '../../../context/AdminStore';
import { useAdminActions } from '../../../hooks/useAdminActions';
import { ADMIN_ROUTES } from '../../../routes/paths';
import { Icon } from '../../patient/icons/Icon';

export function AdminSidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const { preferences, setPreference, notices } = useAdmin();
  const { requestLogout } = useAdminActions();
  const collapsed = preferences.compactMenu;
  const unread = notices.filter((item) => !item.read).length;
  const renderLink = (route: AdminRoute) => (
    <NavLink
      key={route.path}
      to={route.path}
      end
      title={collapsed ? route.label : undefined}
      className={({ isActive }) => (isActive ? 'on' : undefined)}
      onClick={onNavigate}
    >
      <Icon name={route.icon} />
      <span>{route.label}</span>
      {route.path === ADMIN_ROUTES.notifications && unread > 0 && (
        <i className="a-nav-badge" aria-label={`${unread} unread`}>
          {unread > 99 ? '99+' : unread}
        </i>
      )}
    </NavLink>
  );

  return (
    <aside className={open ? 'side open' : 'side'} aria-label="Primary">
      <div className="logo">
        <img src={images.logo} alt="" width={40} height={37} />
        <b>MediVault</b>
      </div>
      <div className="lbl">MENU</div>
      <nav className="nav">{ADMIN_MENU.map(renderLink)}</nav>
      <div className="sep" />
      <div className="lbl">ACCOUNT</div>
      <nav className="nav">
        {ADMIN_ACCOUNT.map(renderLink)}
        <a
          href="#logout"
          title={collapsed ? 'Logout' : undefined}
          onClick={(event) => {
            event.preventDefault();
            onNavigate();
            requestLogout();
          }}
        >
          <Icon name="out" />
          <span>Logout</span>
        </a>
      </nav>
      <div className="promo">
        <Icon name="shk" style={{ width: 30, height: 30 }} />
        <b>
          Better Care.
          <br />
          Together.
        </b>
        <svg
          viewBox="0 0 160 36"
          width="100%"
          height="40"
          fill="none"
          stroke="#1f9e86"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M0 22h55l6-10 7 20 7-26 6 16h78" opacity=".8" />
        </svg>
      </div>
      <button
        className="collapse"
        type="button"
        aria-label={collapsed ? 'Expand menu' : 'Collapse menu'}
        onClick={() => setPreference('compactMenu', !collapsed)}
      >
        <Icon name="left" />
        Collapse
      </button>
    </aside>
  );
}
