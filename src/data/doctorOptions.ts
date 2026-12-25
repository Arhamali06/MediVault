/** Choices for the professional details in Account Settings. */
export const SPECIALIZATION_OPTIONS = [
  'Cardiologist',
  'Dermatologist',
  'Endocrinologist',
  'General Physician',
  'Gynecologist',
  'Neurologist',
  'Orthopedic',
  'Pediatrician',
  'Psychiatrist',
];
export const EXPERIENCE_OPTIONS = [
  '1+ Years',
  '3+ Years',
  '5+ Years',
  '8+ Years',
  '10+ Years',
  '15+ Years',
  '20+ Years',
];

/** Dropdown options, including a saved value that is not in the list. */
export const toOptions = (values: string[], current: string) =>
  (values.includes(current) ? values : [current, ...values]).map((value) => ({
    label: value,
    value,
  }));
