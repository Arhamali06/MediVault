import { useCallback, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppStore';
import { useLogoutRequest } from './useLogoutRequest';
import { PATIENT_ROUTES } from '../routes/paths';

export function useActionHandler() {
  const navigate = useNavigate();
  const app = useApp();
  const requestLogout = useLogoutRequest();

  return useCallback(
    (event: MouseEvent<HTMLElement>) => {
      const el = (event.target as HTMLElement).closest<HTMLElement>('[data-action]');
      if (!el) return;
      const [name, ...rest] = (el.dataset.action ?? '').split(':');
      const arg = rest.join(':');
      if (el.tagName === 'A') event.preventDefault();
      switch (name) {
        case 'collapse':
          app.toggleCollapsed();
          break;
        case 'view-record': {
          const recordId = el.dataset.recordId;
          const record = app.records.find((item) => item.id === recordId);
          if (record) app.openModal({ kind: 'record', id: record.id });
          break;
        }
        case 'logout':
          requestLogout();
          break;
        case 'ask':
          navigate(PATIENT_ROUTES.assistant);
          app.sendMessage(arg);
          break;
      }
    },
    [navigate, app, requestLogout],
  );
}
