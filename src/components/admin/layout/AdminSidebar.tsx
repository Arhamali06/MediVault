import { NavLink } from 'react-router-dom';
import { ADMIN_ACCOUNT, ADMIN_MENU, type AdminRoute } from '../../../config/adminNavigation';
import { useAdmin } from '../../../context/AdminStore';
import { useAdminActions } from '../../../hooks/useAdminActions';
import { ADMIN_ROUTES } from '../../../routes/paths';
import { Icon } from '../../patient/icons/Icon';
import { SidebarHead } from '../../patient/layout/SidebarHead';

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
      <SidebarHead
        panel="Admin"
        collapsed={collapsed}
        onClick={() => setPreference('compactMenu', !collapsed)}
      />
      <nav className="nav" aria-label="Menu">
        {ADMIN_MENU.map(renderLink)}
      </nav>
      <nav className="nav" aria-label="Account">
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
    </aside>
  );
}
