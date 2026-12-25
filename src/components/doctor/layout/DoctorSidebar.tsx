import { NavLink } from 'react-router-dom';
import { images } from '../../../assets';
import { DOCTOR_ACCOUNT, DOCTOR_MENU, type DoctorRoute } from '../../../config/doctorNavigation';
import { useDoctor } from '../../../context/DoctorStore';
import { useDoctorLogout } from '../../../hooks/useDoctorLogout';
import { Icon } from '../../patient/icons/Icon';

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
      <div className="logo">
        <img src={images.logo} alt="" width={40} height={37} />
        <b>MediVault</b>
      </div>
      <div className="lbl">MENU</div>
      <nav className="nav">{DOCTOR_MENU.map(renderLink)}</nav>
      <div className="sep" />
      <div className="lbl">ACCOUNT</div>
      <nav className="nav">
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
      <div className="promo">
        <Icon name="steth" style={{ width: 30, height: 30 }} />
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
        onClick={toggleCollapsed}
      >
        <Icon name="left" />
        Collapse
      </button>
    </aside>
  );
}
