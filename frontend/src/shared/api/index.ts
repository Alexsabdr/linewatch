import { isDemo } from '@/shared/config/env';
import type { LineBackend } from './backend';

let instance: LineBackend | undefined;

/**
 * Picks the data source once at startup. The demo simulation is loaded with a dynamic import, so the
 * production bundle does not carry it.
 */
export async function initBackend(loadDemo: () => Promise<LineBackend>): Promise<LineBackend> {
  if (!instance) {
    instance = isDemo ? await loadDemo() : (await import('./httpBackend')).httpBackend;
  }
  return instance;
}

export function backend(): LineBackend {
  if (!instance) throw new Error('Backend is not initialized: call initBackend() before rendering');
  return instance;
}

export type { ConnectionStatus, IncidentFilter, LineBackend } from './backend';
export { ApiError } from './errors';
