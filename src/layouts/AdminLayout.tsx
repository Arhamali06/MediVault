import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AdminHeader } from '../components/admin/layout/AdminHeader';
import { AdminSidebar } from '../components/admin/layout/AdminSidebar';
import { AdminTabBar } from '../components/admin/layout/AdminTabBar';
import { AdminModalHost } from '../components/admin/modals/AdminModalHost';
import { IconSprite } from '../components/patient/icons/IconSprite';
import { ALL_ADMIN_ROUTES } from '../config/adminNavigation';
import { AdminProvider, useAdmin } from '../context/AdminStore';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useIdleSignOut } from '../hooks/useIdleSignOut';
import { usePatientDocumentScope } from '../hooks/usePatientDocumentScope';
import { useSidebarFold } from '../hooks/useSidebarFold';

/** Admin Dashboard shell. Same frame and design tokens as the Doctor Dashboard (class "doc"). */
export default function AdminLayout() {
  const { user } = useAuth();
  const { pathname, search, hash } = useLocation();
  const standard = pathname.replace(/\/+$/, '').toLowerCase();
  if (standard !== pathname) return <Navigate to={standard + search + hash} replace />;
  if (!user) return null;
  return (
    <AdminProvider user={user}>
      <AdminShell />
    </AdminProvider>
  );
}

function AdminShell() {
  usePatientDocumentScope(); // switches on the shared dashboard styles (body.mv-patient)
  const { pathname } = useLocation();
  const { preferences, toasts } = useAdmin();
  const mainRef = useSidebarFold(preferences.compactMenu);
  useIdleSignOut(preferences.autoSignOut);
  const route = ALL_ADMIN_ROUTES.find((item) => item.path === pathname) ?? ALL_ADMIN_ROUTES[0];
  useDocumentTitle(route.label);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <IconSprite />
      <div
        className={`app doc adm ${route.pageClass}${preferences.compactMenu ? ' collapsed' : ''}`}
      >
        <AdminSidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
        <div
          className={menuOpen ? 'overlay open' : 'overlay'}
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
        <main className="main" ref={mainRef}>
          <AdminHeader route={route} onMenuClick={() => setMenuOpen(true)} />
          <Outlet />
        </main>
        <AdminTabBar />
        <AdminModalHost />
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
