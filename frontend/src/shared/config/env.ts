/** Demo mode runs the whole line in the browser: used for the GitHub Pages build. */
export const isDemo = import.meta.env.VITE_DEMO === 'true';

export const apiBase = import.meta.env.VITE_API_BASE ?? '/api';

export function liveStreamUrl(): string {
  const configured = import.meta.env.VITE_WS_URL;
  if (configured) return configured;
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws/live`;
}
