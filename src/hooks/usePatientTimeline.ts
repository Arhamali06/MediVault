import { useDoctor } from '../context/DoctorStore';
import { statusOf } from '../utils/schedule';

/** What happened with one patient, newest first: records added and appointments completed. */
export function usePatientTimeline(patientId: string) {
  const { records, visits } = useDoctor();
  return [
    ...records
      .filter((record) => record.patientId === patientId)
      .map((record) => ({
        id: record.id,
        date: record.date,
        text:
          record.category === 'Prescription' ? 'Prescription added' : `${record.title} uploaded`,
      })),
    ...visits
      .filter((visit) => visit.patientId === patientId && statusOf(visit) === 'Completed')
      .map((visit) => ({ id: visit.id, date: visit.date, text: 'Appointment completed' })),
  ].sort((a, b) => b.date.localeCompare(a.date));
}
