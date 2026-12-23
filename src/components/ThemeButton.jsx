import React, { useState } from 'react';
import { cycleTheme, getThemePref } from '../lib/theme.js';

export function ThemeButton() {
  const [pref, setPref] = useState(() => getThemePref());
  const label = pref === 'dark' ? 'Dark' : pref === 'system' ? 'System' : 'Light';

  return (
    <button
      type="button"
      className="s-pref-ico"
      aria-label={`Theme: ${label}`}
      title={`Theme: ${label}`}
      onClick={() => setPref(cycleTheme(pref))}
    >
      {pref === 'dark' && (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
          <path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z" />
        </svg>
      )}
      {pref === 'light' && (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      )}
      {pref === 'system' && (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none" />
        </svg>
      )}
    </button>
  );
}
