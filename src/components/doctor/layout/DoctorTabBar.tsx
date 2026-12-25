import { NavLink } from 'react-router-dom';
import { DOCTOR_ROUTES } from '../../../routes/paths';
import { Icon } from '../../patient/icons/Icon';
import type { IconName } from '../../patient/icons/iconNames';

const TABS: { path: string; label: string; icon: IconName }[] = [
  { path: DOCTOR_ROUTES.home, label: 'Home', icon: 'home' },
  { path: DOCTOR_ROUTES.appointments, label: 'Appointments', icon: 'cal' },
  { path: DOCTOR_ROUTES.patients, label: 'Patients', icon: 'users' },
];

/** Bottom navigation shown on phones only. */
export function DoctorTabBar({ onMore }: { onMore: () => void }) {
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
      <button type="button" onClick={onMore}>
        <Icon name="grid" />
        More
      </button>
    </nav>
  );
}
