import { NavLink } from 'react-router-dom';
import { images } from '../../../assets';
import { ACCOUNT_ROUTES, MENU_ROUTES, type AppRoute } from '../../../config/patientNavigation';
import { Icon } from '../icons/Icon';

interface SidebarProps {
  open: boolean;
  onNavigate: () => void;
}

const linkClass = ({ isActive }: { isActive: boolean }) => (isActive ? 'on' : undefined);

export function Sidebar({ open, onNavigate }: SidebarProps) {
  const renderLink = (route: AppRoute) => (
    <NavLink key={route.path} to={route.path} end className={linkClass} onClick={onNavigate}>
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
      <nav className="nav">{MENU_ROUTES.map(renderLink)}</nav>

      <div className="sep" />
      <div className="lbl">ACCOUNT</div>
      <nav className="nav">
        {ACCOUNT_ROUTES.map(renderLink)}
        <a
          href="#logout"
          data-action="logout"
          onClick={(event) => {
            event.preventDefault();
            onNavigate();
          }}
        >
          <Icon name="out" />
          Logout
        </a>
      </nav>

      <div className="promo">
        <Icon name="heart" style={{ width: 28, height: 28 }} />
        <b>
          Your Health
          <br />
          Our Priority
        </b>
        <small>Better Care. Together.</small>
        <svg
          viewBox="0 0 160 36"
          width="100%"
          height="36"
          fill="none"
          stroke="#1f9e86"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M0 22h55l6-10 7 20 7-26 6 16h78" opacity=".8" />
        </svg>
      </div>

      <button className="collapse" type="button" data-action="collapse">
        <Icon name="left" />
        Collapse
      </button>
    </aside>
  );
}
