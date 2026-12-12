import type { IncidentKind, IncidentStatus, Severity } from '@/shared/api/schemas';

export const SEVERITY_LABEL: Record<Severity, string> = { WARNING: 'Предупреждение', CRITICAL: 'Авария' };
export const INCIDENT_STATUS_LABEL: Record<IncidentStatus, string> = {
  OPEN: 'Новый',
  ACKNOWLEDGED: 'Квитирован',
  RESOLVED: 'Закрыт',
};
export const INCIDENT_KIND_LABEL: Record<IncidentKind, string> = { THRESHOLD: 'Порог', ANOMALY: 'Аномалия' };
