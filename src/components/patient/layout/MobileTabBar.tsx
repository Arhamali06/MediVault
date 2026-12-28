import { NavLink } from 'react-router-dom';
import type { IconName } from '../icons/iconNames';
import { Icon } from '../icons/Icon';
import { PATIENT_ROUTES } from '../../../routes/paths';

const TABS: { path: string; label: string; icon: IconName }[] = [
  { path: PATIENT_ROUTES.home, label: 'Home', icon: 'home' },
  { path: PATIENT_ROUTES.records, label: 'Records', icon: 'file' },
  { path: PATIENT_ROUTES.appointments, label: 'Appointments', icon: 'cal' },
  { path: PATIENT_ROUTES.settings, label: 'Settings', icon: 'gear' },
];

/** Bottom navigation shown on phones only (see styles/responsive.css). */
export function MobileTabBar() {
  return (
    <nav className="tabbar" aria-label="Quick navigation">
      {TABS.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          end
          className={({ isActive }) => (isActive ? 'on' : undefined)}
        >
          <Icon name={tab.icon} />
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
