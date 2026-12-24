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
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
