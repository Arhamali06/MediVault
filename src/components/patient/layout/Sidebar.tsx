import { NavLink } from 'react-router-dom';
import { ACCOUNT_ROUTES, MENU_ROUTES, type AppRoute } from '../../../config/patientNavigation';
import { useApp } from '../../../context/AppStore';
import { Icon } from '../icons/Icon';
import { SidebarHead } from './SidebarHead';

interface SidebarProps {
  open: boolean;
  onNavigate: () => void;
}

const linkClass = ({ isActive }: { isActive: boolean }) => (isActive ? 'on' : undefined);

export function Sidebar({ open, onNavigate }: SidebarProps) {
  const { collapsed } = useApp();
  const renderLink = (route: AppRoute) => (
    <NavLink
      key={route.path}
      to={route.path}
      end
      title={collapsed ? route.label : undefined}
      className={linkClass}
      onClick={onNavigate}
    >
      <Icon name={route.icon} />
      <span>{route.label}</span>
    </NavLink>
  );

  return (
    <aside className={open ? 'side open' : 'side'} aria-label="Primary">
      <SidebarHead panel="Patient" collapsed={collapsed} data-action="collapse" />
      <nav className="nav" aria-label="Menu">
        {MENU_ROUTES.map(renderLink)}
      </nav>

      <nav className="nav" aria-label="Account">
        {ACCOUNT_ROUTES.map(renderLink)}
        <a
          href="#logout"
          title={collapsed ? 'Logout' : undefined}
          data-action="logout"
          onClick={(event) => {
            event.preventDefault();
            onNavigate();
          }}
        >
          <Icon name="out" />
          <span>Logout</span>
        </a>
      </nav>
    </aside>
  );
}
