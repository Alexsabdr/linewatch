import type { UnitStatus, UnitType } from '@/shared/api/schemas';

export const STATUS_LABEL: Record<UnitStatus, string> = {
  OK: 'Норма',
  WARNING: 'Предупреждение',
  CRITICAL: 'Авария',
  OFFLINE: 'Нет связи',
};

/** Status colors follow ISA-101: grey for normal, color only for what needs attention. */
export const STATUS_TONE: Record<UnitStatus, 'neutral' | 'warning' | 'danger' | 'muted'> = {
  OK: 'neutral',
  WARNING: 'warning',
  CRITICAL: 'danger',
  OFFLINE: 'muted',
};

export const UNIT_TYPE_LABEL: Record<UnitType, string> = {
  FEEDER: 'Питатель',
  PRESS: 'Пресс',
  OVEN: 'Печь',
  COOLER: 'Охладитель',
  CONVEYOR: 'Конвейер',
  PACKER: 'Упаковка',
};

const SEVERITY_ORDER: Record<UnitStatus, number> = { OK: 0, OFFLINE: 1, WARNING: 2, CRITICAL: 3 };

export function worstStatus(statuses: readonly UnitStatus[]): UnitStatus {
  return statuses.reduce<UnitStatus>((worst, s) => (SEVERITY_ORDER[s] > SEVERITY_ORDER[worst] ? s : worst), 'OK');
}
