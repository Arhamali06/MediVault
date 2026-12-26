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
        case 'go':
          navigate(arg);
          break;
        case 'upload':
          app.openModal({ kind: 'upload' });
          break;
        case 'share':
          app.openModal({ kind: 'share' });
          break;
        case 'toast':
          app.notify(arg);
          break;
        case 'collapse':
          app.toggleCollapsed();
          break;
        case 'filter':
          app.setFilter(arg);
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
        case 'focus':
          document.querySelector<HTMLElement>(arg)?.focus();
          break;
        case 'theme': {
          if (arg === 'light' || arg === 'dark') app.setTheme(arg);
          break;
        }
        case 'download-records': {
          const rows = [
            'Title,Provider,Date,Category,Status',
            ...app.records.map(
              (r) => `"${r.title}","${r.provider}",${r.recordDate},${r.category},${r.status}`,
            ),
          ];
          const link = document.createElement('a');
          link.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' }));
          link.download = 'medivault-records.csv';
          link.click();
          URL.revokeObjectURL(link.href);
          app.notify('Records downloaded');
          break;
        }
      }
    },
    [navigate, app, requestLogout],
  );
}
