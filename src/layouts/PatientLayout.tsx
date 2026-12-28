import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useActionHandler } from '../hooks/useActionHandler';
import { usePatientDocumentScope } from '../hooks/usePatientDocumentScope';
import { useSidebarFold } from '../hooks/useSidebarFold';
import { AppProvider, useApp } from '../context/AppStore';
import { ModalHost } from '../components/patient/modals/ModalHost';
import { ToastHost } from '../components/patient/ui/ToastHost';
import { ALL_ROUTES } from '../config/patientNavigation';
import { IconSprite } from '../components/patient/icons/IconSprite';
import { Header } from '../components/patient/layout/Header';
import { MobileTabBar } from '../components/patient/layout/MobileTabBar';
import { Sidebar } from '../components/patient/layout/Sidebar';

/** Patient Dashboard shell. Owns the dashboard store, so its state is reset on logout. */
export default function PatientLayout() {
  const { user } = useAuth();
  const { pathname, search, hash } = useLocation();
  // "/patient/records/" and "/Patient/Records" open the same page, but titles and the active menu
  // item need the exact address, so send them to the standard form.
  const standard = pathname.replace(/\/+$/, '').toLowerCase();
  if (standard !== pathname) return <Navigate to={standard + search + hash} replace />;
  if (!user) return null;
  return (
    <AppProvider key={user.profileId} patientId={user.profileId}>
      <PatientShell />
    </AppProvider>
  );
}

function PatientShell() {
  usePatientDocumentScope();
  const { pathname } = useLocation();
  const route = ALL_ROUTES.find((item) => item.path === pathname) ?? ALL_ROUTES[0];
  useDocumentTitle(route.label);
  const [menuOpen, setMenuOpen] = useState(false);
  const onAction = useActionHandler();
  const { collapsed } = useApp();
  const mainRef = useSidebarFold(collapsed);

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <IconSprite />
      <div className={`app ${route.pageClass}${collapsed ? ' collapsed' : ''}`} onClick={onAction}>
        <Sidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
        <div
          className={menuOpen ? 'overlay open' : 'overlay'}
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
        <main className="main" ref={mainRef}>
          <Header route={route} onMenuClick={() => setMenuOpen(true)} />
          <Outlet />
        </main>
        <MobileTabBar />
        <ModalHost />
        <ToastHost />
      </div>
    </>
  );
}
