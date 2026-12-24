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
import { EDITING, loadSite, site, withBrand } from './editable/site.js';

/* The settings load first, so the page never shows an old text and then swaps it. */
async function start() {
  const root = createRoot(document.getElementById('root'));
  let turn = 0;
  await loadSite();
  document.title = withBrand(document.title);
  if (site.logo) document.head.append(Object.assign(document.createElement('link'), { rel: 'icon', href: site.logo }));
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
