import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/urbanist/wght.css';
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-600.css';
import './styles/tokens.css';
import './styles/home.css';
import './styles/pages.css';
import './styles/postonce.css';
import './styles/app.css';
import './styles/clipy-site.css';
import './styles/clipy-app.css';
import './styles/clipy-pages.css';
import './styles/clipy-admin.css';
import './styles/clipy-docs.css';
import './styles/clipy-dash.css';
import { EDITING, loadSite, homeTitle, site } from './editable/site.js';

/* The settings load first, so the page never shows an old text and then swaps it. */
async function start() {
  const root = createRoot(document.getElementById('root'));
  let turn = 0;
  /* The fonts are ready before the first draw too. Otherwise the headline changes shape while people start to scroll. */
  const fonts = Promise.all(['700 1em "Urbanist Variable"', '400 1em Poppins', '600 1em Poppins'].map((f) => document.fonts.load(f))).catch(() => {});
  await Promise.all([loadSite(), Promise.race([fonts, new Promise((r) => { setTimeout(r, 1500); })])]);
  document.title = homeTitle();
  if (site.icon || site.logo) document.querySelector('link[rel=icon]').href = site.icon || site.logo;
  if (site.description) document.querySelector('meta[name=description]').content = site.description;
  const { default: App } = await import('./App.jsx');
  const draw = () => root.render(<React.StrictMode><App key={turn} /></React.StrictMode>);
  draw();
  if (!EDITING) return;
  const { startPicker } = await import('./editable/picker.js');
  startPicker(async () => {
    const y = window.scrollY;
    await loadSite(true);
    turn += 1;
    draw();
    setTimeout(() => window.scrollTo(0, y), 80);
  });
}
start();
