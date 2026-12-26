import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.js';
import './index.css';

// Always start cleanly at the top on initial load / reload
if ('scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual';
}
window.scrollTo(0, 0);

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

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}
