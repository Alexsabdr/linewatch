import { useTelemetry } from '@/entities/telemetry/store';
import { STATUS_LABEL, worstStatus } from '@/entities/unit/model';
import { formatNumber } from '@/shared/lib/format';
import styles from './KpiBar.module.css';

const SHIFT_MINUTES = 8 * 60;

/** Headline numbers of the shift: everything an operator checks at a glance. */
export function KpiBar() {
  const snapshot = useTelemetry((s) => s.snapshot);
  const units = useTelemetry((s) => s.units);
  const connection = useTelemetry((s) => s.connection);

  const states = snapshot?.units ?? [];
  const overall = worstStatus(states.map((s) => s.status));
  const healthy = states.filter((s) => s.status === 'OK').length;
  const packer = units.find((u) => u.type === 'PACKER');
  const rate = packer ? states.find((s) => s.unitId === packer.id)?.values.SPEED : undefined;
  const open = snapshot?.openIncidents ?? 0;

  return (
    <div className={styles.bar}>
      <Tile
        label="Состояние линии"
        value={snapshot ? STATUS_LABEL[overall] : '—'}
        hint={connection === 'online' ? 'Данные в реальном времени' : 'Переподключение…'}
        tone={overall === 'CRITICAL' ? 'danger' : overall === 'WARNING' ? 'warning' : 'accent'}
      />
      <Tile
        label="Выпуск"
        value={rate === undefined ? '—' : formatNumber(rate, 0)}
        suffix="шт/мин"
        hint={rate === undefined ? '' : `≈ ${formatNumber(rate * SHIFT_MINUTES, 0)} шт за смену`}
      />
      <Tile
        label="Узлы в норме"
        value={`${healthy} / ${units.length}`}
        hint={healthy === units.length ? 'Все узлы работают штатно' : 'Есть отклонения'}
        tone={healthy < units.length ? 'warning' : undefined}
      />
      <Tile
        label="Новые инциденты"
        value={String(open)}
        hint={open > 0 ? 'Требуют квитирования' : 'Нет неквитированных'}
        tone={open > 0 ? 'danger' : undefined}
      />
    </div>
  );
}

function Tile({
  label,
  value,
  suffix,
  hint,
  tone,
}: {
  label: string;
  value: string;
  suffix?: string;
  hint: string;
  tone?: 'warning' | 'danger' | 'accent';
}) {
  return (
    <div className={`${styles.tile} ${tone ? styles[tone] : ''}`}>
      <div className={styles.label}>{label}</div>
      <div className={styles.value}>
        {value}
        {suffix && <small> {suffix}</small>}
      </div>
      <div className={styles.hint}>{hint}</div>
    </div>
  );
}
