import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { MenuItem } from '../components/doctor/ui/ActionMenu';
import { useAdmin } from '../context/AdminStore';
import { ADMIN_ROUTES } from '../routes/paths';
import { markAdminNotices, setAccountStatus } from '../services/clinic/admin';
import type { AdminUser } from '../types/admin';
import type { AccountState, AdminNotice } from '../types/clinic';
import { useAuth } from './useAuth';

/** Actions that several admin pages offer, always with the same confirmation and feedback. */
export function useAdminActions() {
  const { openModal, notify, visits, userById } = useAdmin();
  const { logout } = useAuth();
  const navigate = useNavigate();

  /** Asks first, then suspends or reactivates one or more accounts. */
  const changeStatus = (users: AdminUser[], status: AccountState, onDone?: () => void) => {
    const targets = users.filter(
      (user) => (user.status === 'Suspended') !== (status === 'Suspended'),
    );
    if (!targets.length) {
      notify(`The selected accounts are already ${status === 'Active' ? 'active' : 'suspended'}.`);
      return;
    }
    const suspending = status === 'Suspended';
    const who = targets.length === 1 ? targets[0].name : `${targets.length} accounts`;
    const ids = new Set(targets.map((user) => user.id));
    const upcoming = visits.filter(
      (visit) =>
        visit.status === 'Accepted' && (ids.has(visit.doctorId) || ids.has(visit.patientId)),
    ).length;
    const hasDoctor = targets.some((user) => user.role === 'Doctor');
    openModal({
      kind: 'confirm',
      title: suspending ? `Suspend ${who}?` : `Reactivate ${who}?`,
      message: suspending
        ? `Signing in is blocked at once.${
            hasDoctor ? ' Patients can no longer find or book a suspended doctor.' : ''
          }${
            upcoming
              ? ` ${upcoming} upcoming appointment${upcoming === 1 ? ' stays' : 's stay'} in place.`
              : ''
          } Nothing is deleted, and you can reactivate the account later.`
        : `Signing in works again.${
            hasDoctor ? ' Verified doctors can be found and booked by patients again.' : ''
          }`,
      confirmLabel: suspending ? 'Suspend' : 'Reactivate',
      danger: suspending,
      onConfirm: () => {
        const count = setAccountStatus([...ids], status);
        const verb = suspending ? 'suspended' : 'reactivated';
        notify(count === 1 ? `${targets[0].name} was ${verb}.` : `${count} accounts were ${verb}.`);
        onDone?.();
      },
    });
  };

  /** Items of the "more actions" menu of a user. */
  const menuFor = (user: AdminUser): MenuItem[] => [
    {
      label: 'Edit information',
      icon: 'pen',
      onSelect: () => openModal({ kind: 'edit-user', id: user.id }),
    },
    {
      label: 'View account activity',
      icon: 'hist',
      onSelect: () => openModal({ kind: 'user-activity', id: user.id }),
    },
    user.status === 'Suspended'
      ? {
          label: 'Reactivate account',
          icon: 'okc',
          onSelect: () => changeStatus([user], 'Active'),
        }
      : {
          label: 'Suspend account',
          icon: 'ban',
          danger: true,
          onSelect: () => changeStatus([user], 'Suspended'),
        },
  ];

  /** Marks a notification as read and opens the screen it is about. */
  const openNotice = (notice: AdminNotice) => {
    markAdminNotices(true, notice.id);
    const about = userById(notice.userId);
    if (notice.topic === 'verification') {
      const pending = about?.role === 'Doctor' && about.verification === 'Pending';
      navigate(`${ADMIN_ROUTES.doctors}?tab=${pending ? 'pending' : 'reviewed'}`);
      if (about) openModal({ kind: 'review', id: about.id });
    } else if (notice.topic === 'platform') {
      navigate(ADMIN_ROUTES.home);
    } else {
      navigate(about?.role === 'Patient' ? ADMIN_ROUTES.patients : ADMIN_ROUTES.users);
      if (about) {
        openModal({ kind: notice.topic === 'user' ? 'user' : 'user-activity', id: about.id });
      }
    }
  };

  const requestLogout = useCallback(
    () =>
      openModal({
        kind: 'confirm',
        title: 'Log out?',
        message: 'You will be signed out of MediVault and returned to the sign-in screen.',
        confirmLabel: 'Log out',
        onConfirm: () => void logout(),
      }),
    [openModal, logout],
  );

  return { changeStatus, menuFor, openNotice, requestLogout };
}
