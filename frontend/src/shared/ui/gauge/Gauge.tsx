import { arcPath, START_ANGLE, SWEEP, valueAngle } from './arc';
import styles from './Gauge.module.css';

export interface GaugeProps {
  label: string;
  unit: string;
  value: number | undefined;
  min: number;
  max: number;
  warn?: [low: number | null, high: number | null];
  crit?: [low: number | null, high: number | null];
  digits?: number;
  state?: 'normal' | 'caution' | 'alarm';
}

const C = 60;
const R = 48;

/** A dial instrument drawn in SVG: the needle animates with CSS, zones show the alarm limits. */
export function Gauge({ label, unit, value, min, max, warn, crit, digits = 1, state = 'normal' }: GaugeProps) {
  const angle = value === undefined ? START_ANGLE : valueAngle(value, min, max);
  const zone = (from: number | null, to: number | null, className: string) =>
    from !== null && to !== null && to > from ? (
      <path
        className={`${styles.zone} ${className}`}
        d={arcPath(C, C, R, valueAngle(from, min, max), valueAngle(to, min, max))}
      />
    ) : null;

  return (
    <figure className={`${styles.gauge} ${state !== 'normal' ? styles[state] : ''}`} style={{ margin: 0 }}>
      <svg viewBox="0 0 120 100" className={styles.svg} aria-hidden>
        <path className={styles.track} d={arcPath(C, C, R, START_ANGLE, START_ANGLE + SWEEP)} />
        {warn && zone(warn[1], crit?.[1] ?? max, styles.warn)}
        {warn && zone(crit?.[0] ?? min, warn[0], styles.warn)}
        {crit && zone(crit[1], max, styles.crit)}
        {crit && zone(min, crit[0], styles.crit)}
        <line
          className={styles.needle}
          x1={C}
          y1={C}
          x2={C + R - 14}
          y2={C}
          style={{ transform: `rotate(${angle}deg)` }}
        />
        <circle className={styles.hub} cx={C} cy={C} r="4" />
      </svg>
      <figcaption>
        <div className={styles.value} aria-live="off">
          {value === undefined
            ? '—'
            : value.toLocaleString('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits })}{' '}
          <small>{unit}</small>
        </div>
        <div className={styles.label}>{label}</div>
      </figcaption>
    </figure>
  );
}
