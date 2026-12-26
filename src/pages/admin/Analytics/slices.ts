import type { Slice } from '../../../components/admin/ui/Charts';
import { CHART } from '../../../data/adminOptions';
import type { AdminDoctor, AdminUser, AdminVisit, VisitStatus } from '../../../types/admin';

/** Parts of the ring charts, the same on the Overview and in Analytics. */

const count = <T>(list: T[], test: (item: T) => boolean): number => list.filter(test).length;

export const verificationSlices = (doctors: AdminDoctor[]): Slice[] => {
  const of = (status: AdminDoctor['verification']) =>
    count(doctors, (item) => item.verification === status);
  return [
    { label: 'Verified', value: of('Verified'), color: CHART.green },
    { label: 'Pending', value: of('Pending'), color: CHART.blue },
    { label: 'Rejected', value: of('Rejected'), color: CHART.red },
  ];
};

export const visitSlices = (visits: AdminVisit[]): Slice[] => {
  const of = (...statuses: VisitStatus[]) =>
    count(visits, (item) => statuses.includes(item.status));
  return [
    { label: 'Pending', value: of('Pending'), color: CHART.blue },
    { label: 'Accepted', value: of('Accepted'), color: CHART.green },
    { label: 'Completed', value: of('Completed'), color: CHART.violet },
    { label: 'Rejected', value: of('Rejected'), color: CHART.red },
    { label: 'Cancelled', value: of('Cancelled'), color: CHART.orange },
    { label: 'No-show or expired', value: of('No-show', 'Expired'), color: CHART.gray },
  ];
};

export const accountSlices = (users: AdminUser[]): Slice[] => {
  const of = (status: AdminUser['status']) => count(users, (item) => item.status === status);
  return [
    { label: 'Active', value: of('Active'), color: CHART.green },
    { label: 'Inactive', value: of('Inactive'), color: CHART.gray },
    { label: 'Suspended', value: of('Suspended'), color: CHART.red },
  ];
};
