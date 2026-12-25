import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';
import './index.css';

// Restore deep-linked route from GitHub Pages 404.html redirect (?p=...)
const params = new URLSearchParams(window.location.search);
const redirectedPath = params.get('p');
if (redirectedPath) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const clean = redirectedPath.startsWith('/') ? redirectedPath : `/${redirectedPath}`;
  window.history.replaceState(null, '', `${base}${clean}`);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
