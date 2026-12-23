const KEY = 'clipy-theme';

export function getThemePref() {
  try {
    return localStorage.getItem(KEY) || 'light';
  } catch {
    return 'light';
  }
}

export function applyTheme(pref) {
  const clean = pref === 'dark' || pref === 'system' ? pref : 'light';
  try {
    localStorage.setItem(KEY, clean);
  } catch {}
  const resolved =
    clean === 'dark' ||
    (clean === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
      ? 'dark'
      : 'light';
  document.documentElement.setAttribute('data-theme', resolved);
  document.documentElement.setAttribute('data-theme-pref', clean);
  return clean;
}

export function cycleTheme(current) {
  if (current === 'light') return applyTheme('dark');
  if (current === 'dark') return applyTheme('system');
  return applyTheme('light');
}
