export interface PasswordStrength {
  /** 0 (empty/too weak) to 4 (strong). Drives how many meter segments are filled. */
  score: 0 | 1 | 2 | 3 | 4;
  label: '' | 'Weak' | 'Fair' | 'Good' | 'Strong';
}

const LABELS: PasswordStrength['label'][] = ['', 'Weak', 'Fair', 'Good', 'Strong'];

export function getPasswordStrength(password: string): PasswordStrength {
  if (!password) return { score: 0, label: '' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;
  const s = Math.max(1, score) as PasswordStrength['score'];
  return { score: s, label: LABELS[s] };
}
