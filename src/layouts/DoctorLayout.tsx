import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { DoctorHeader } from '../components/doctor/layout/DoctorHeader';
import { DoctorSidebar } from '../components/doctor/layout/DoctorSidebar';
import { DoctorTabBar } from '../components/doctor/layout/DoctorTabBar';
import { DoctorModalHost } from '../components/doctor/modals/DoctorModalHost';
import { IconSprite } from '../components/patient/icons/IconSprite';
import { ALL_DOCTOR_ROUTES } from '../config/doctorNavigation';
import { DoctorProvider, useDoctor } from '../context/DoctorStore';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { usePatientDocumentScope } from '../hooks/usePatientDocumentScope';
import { useSidebarFold } from '../hooks/useSidebarFold';

/** Doctor Dashboard shell. Same frame and design tokens as the Patient Dashboard. */
export default function DoctorLayout() {
  const { user } = useAuth();
  const { pathname, search, hash } = useLocation();
  const standard = pathname.replace(/\/+$/, '').toLowerCase();
  if (standard !== pathname) return <Navigate to={standard + search + hash} replace />;
  if (!user) return null;
  return (
    <DoctorProvider key={user.profileId} doctorId={user.profileId}>
      <DoctorShell />
    </DoctorProvider>
  );
}

function DoctorShell() {
  usePatientDocumentScope(); // switches on the shared dashboard styles (body.mv-patient)
  const { pathname } = useLocation();
  const { collapsed, toasts } = useDoctor();
  const mainRef = useSidebarFold(collapsed);
  const route = ALL_DOCTOR_ROUTES.find((item) => item.path === pathname) ?? ALL_DOCTOR_ROUTES[0];
  useDocumentTitle(route.label);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <IconSprite />
      <div className={`app doc ${route.pageClass}${collapsed ? ' collapsed' : ''}`}>
        <DoctorSidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
        <div
          className={menuOpen ? 'overlay open' : 'overlay'}
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
        <main className="main" ref={mainRef}>
          <DoctorHeader route={route} onMenuClick={() => setMenuOpen(true)} />
          <Outlet />
        </main>
        <DoctorTabBar />
        <DoctorModalHost />
        <div className="toasts" role="status" aria-live="polite">
          {toasts.map((toast) => (
            <div key={toast.id} className="toast">
              {toast.text}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
