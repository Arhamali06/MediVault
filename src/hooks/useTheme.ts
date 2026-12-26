import { useCallback, useEffect, useState } from 'react';
import { THEME_KEY, applyTheme, loadTheme, saveTheme, toTheme, type Theme } from '../utils/theme';

/** The saved light or dark theme, kept the same in every open tab. */
export function useTheme(): [Theme, (theme: Theme) => void] {
  const [theme, setTheme] = useState(loadTheme);

  useEffect(() => applyTheme(theme), [theme]);
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_KEY) setTheme(toTheme(event.newValue));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const choose = useCallback((next: Theme) => {
    saveTheme(next);
    setTheme(next);
  }, []);
  return [theme, choose];
}
