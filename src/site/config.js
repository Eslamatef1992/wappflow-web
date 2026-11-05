import { useEffect, useState } from 'react';

// Where the dashboard (wappflow-admin) and the API (wappflow-api) live.
// Set them at build time:  VITE_APP_URL=https://app.wappflow.com npm run build
export const APP_URL = (import.meta.env.VITE_APP_URL || 'http://localhost:5173').replace(/\/$/, '');
export const API_URL = (import.meta.env.VITE_API_URL || APP_URL).replace(/\/$/, '');

/** Link into the dashboard, carrying the visitor's language. */
export function app(path) {
  let lang = 'en';
  try { lang = localStorage.getItem('wf_lang') || document.documentElement.lang || 'en'; } catch { /* ignore */ }
  return `${APP_URL}${path}${path.includes('?') ? '&' : '?'}lang=${lang}`;
}

/** Public platform config (plans, trial length). Falls back to built-in plans if the API is unreachable. */
export function useConfig() {
  const [config, setConfig] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch(`${API_URL}/api/auth/config`).then((r) => (r.ok ? r.json() : null)).then((c) => alive && setConfig(c)).catch(() => {});
    return () => { alive = false; };
  }, []);
  return config;
}
