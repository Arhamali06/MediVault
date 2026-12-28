import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Logo from '../components/auth/ui/Logo';
import Icon from '../components/auth/ui/Icon';
import { icons } from '../assets/auth';
import { useTheme } from '../hooks/useTheme';
import { AUTH_ROUTES } from '../routes/paths';
import { cx } from '../utils/classNames';

interface AuthLayoutProps {
  title: string;
  /** Optional second headline line, shown in teal. */
  accent?: string;
  lead: string;
  art: string;
  artWidth?: number;
  /** Shows a "Back to Login" link under the hero. */
  showBack?: boolean;
  /** Wider card for the registration forms. */
  wide?: boolean;
  /** Tighter card so short screens (role selection) fit without scrolling. */
  compact?: boolean;
  children: ReactNode;
}

const HIGHLIGHTS = [
  { icon: icons.secure, title: 'Secure', sub: '& Private' },
  { icon: icons.access, title: 'Easy Access', sub: 'Anytime' },
  { icon: icons.healthcare, title: 'Better', sub: 'Healthcare' },
] as const;

/** Two-column auth shell: illustrated hero on the left, white card on the right. */
export default function AuthLayout({ title, accent, lead, art, artWidth = 500, showBack, wide, compact, children }: AuthLayoutProps) {
  const [theme, setTheme] = useTheme();
  const other = theme === 'dark' ? 'light' : 'dark';
  return (
    <main className="auth">
      <button type="button" className="auth__theme" onClick={() => setTheme(other)} aria-label={`Switch to ${other} theme`} title={`Switch to ${other} theme`}>
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={20} />
      </button>
      <section className="auth__hero" aria-label="MediVault">
        <Logo />
        <div className="auth__body">
          <h1 className="auth__title">
            {title}
            {accent && <><br /><span className="auth__accent">{accent}</span></>}
          </h1>
          <p className="auth__lead">{lead}</p>
          <span className="rule" aria-hidden="true" />
          <div className="auth__stage"><img className="auth__art" src={art} alt="" style={{ maxWidth: artWidth }} /></div>
        </div>
        <div className="auth__foot">
          <ul className="auth__points">
            {HIGHLIGHTS.map((h) => (
              <li key={h.title}>
                <img src={h.icon} alt="" />
                <span><strong>{h.title}</strong>{h.sub}</span>
              </li>
            ))}
          </ul>
          {showBack && (
            <Link to={AUTH_ROUTES.login} className="auth__back">
              <Icon name="arrowLeft" size={22} /> Back to Login
            </Link>
          )}
        </div>
      </section>
      <section className="auth__panel">
        <div className={cx('mv-card', wide && 'mv-card--wide', compact && 'mv-card--compact')}>{children}</div>
      </section>
    </main>
  );
}
