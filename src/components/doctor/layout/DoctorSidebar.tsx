import { NavLink } from 'react-router-dom';
import { DOCTOR_ACCOUNT, DOCTOR_MENU, type DoctorRoute } from '../../../config/doctorNavigation';
import { useDoctor } from '../../../context/DoctorStore';
import { useDoctorLogout } from '../../../hooks/useDoctorLogout';
import { Icon } from '../../patient/icons/Icon';
import { SidebarHead } from '../../patient/layout/SidebarHead';

interface DoctorSidebarProps {
  open: boolean;
  onNavigate: () => void;
}

export function DoctorSidebar({ open, onNavigate }: DoctorSidebarProps) {
  const { collapsed, toggleCollapsed } = useDoctor();
  const requestLogout = useDoctorLogout();
  const renderLink = (route: DoctorRoute) => (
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
    </NavLink>
  );

  return (
    <aside className={open ? 'side open' : 'side'} aria-label="Primary">
      <SidebarHead panel="Doctor" collapsed={collapsed} onClick={toggleCollapsed} />
      <nav className="nav" aria-label="Menu">
        {DOCTOR_MENU.map(renderLink)}
      </nav>
      <nav className="nav" aria-label="Account">
        {DOCTOR_ACCOUNT.map(renderLink)}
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
