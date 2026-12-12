import type { CSSProperties, KeyboardEvent } from 'react';
import { channelId, useTelemetry } from '@/entities/telemetry/store';
import { STATUS_LABEL } from '@/entities/unit/model';
import type { Unit, UnitState, UnitStatus } from '@/shared/api/schemas';
import { formatNumber } from '@/shared/lib/format';
import { GLYPHS } from './glyphs';
import { BELT_Y, VIEW_HEIGHT, VIEW_WIDTH, heatOf, intensityOf, sparklinePath, stationX } from './geometry';
import styles from './LineScheme.module.css';

interface LineSchemeProps {
  selectedId?: string;
  onSelect: (unitId: string) => void;
}

const PRODUCTS = 10;

/**
 * Mnemonic diagram of the line. Colors follow ISA-101 (grey when normal, color only for abnormal
 * states); motion is driven by live values: belt and products move at the measured line speed.
 */
export function LineScheme({ selectedId, onSelect }: LineSchemeProps) {
  const units = useTelemetry((s) => s.units);
  const snapshot = useTelemetry((s) => s.snapshot);
  const states = new Map(snapshot?.units.map((u) => [u.unitId, u]));
  const conveyor = units.find((u) => u.type === 'CONVEYOR');
  const lineSpeed = conveyor ? intensityOf(states.get(conveyor.id), conveyor.channels) : 1;
  const running = !!snapshot && lineSpeed > 0.05;
  const travel = { '--travel': `${(16 / Math.max(lineSpeed, 0.2)).toFixed(2)}s` } as CSSProperties;

  return (
    <svg
      className={styles.scheme}
      viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
      role="group"
      aria-label="Мнемосхема производственной линии"
    >
      <defs>
        <linearGradient id="lw-belt" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--surface-2)" />
          <stop offset="1" stopColor="var(--pipe)" />
        </linearGradient>
        <radialGradient id="lw-glow">
          <stop offset="0" stopColor="#ff8a3d" />
          <stop offset="1" stopColor="#ff3d00" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g className={running ? styles.running : undefined} style={travel}>
        <rect
          x="40"
          y={BELT_Y}
          width={VIEW_WIDTH - 80}
          height="16"
          rx="8"
          fill="url(#lw-belt)"
          className={styles.belt}
        />
        <line x1="52" x2={VIEW_WIDTH - 52} y1={BELT_Y + 8} y2={BELT_Y + 8} className={styles.beltMarks} />
        {running &&
          Array.from({ length: PRODUCTS }, (_, i) => (
            <rect
              key={i}
              x="40"
              y={BELT_Y - 11}
              width="14"
              height="11"
              rx="2"
              className={styles.product}
              style={{ animationDelay: `calc(var(--travel) * ${-i / PRODUCTS})` }}
            />
          ))}
      </g>

      {units.map((unit, index) => (
        <Station
          key={unit.id}
          unit={unit}
          state={states.get(unit.id)}
          x={stationX(index, units.length)}
          selected={unit.id === selectedId}
          onSelect={onSelect}
        />
      ))}
    </svg>
  );
}

interface StationProps {
  unit: Unit;
  state: UnitState | undefined;
  x: number;
  selected: boolean;
  onSelect: (unitId: string) => void;
}

function Station({ unit, state, x, selected, onSelect }: StationProps) {
  const status: UnitStatus = state?.status ?? 'OFFLINE';
  const main = unit.channels[0];
  const history = useTelemetry((s) => (main ? s.history[channelId(unit.id, main.metric)] : undefined));
  const Glyph = GLYPHS[unit.type];
  const running = status !== 'OFFLINE';
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(unit.id);
    }
  };

  return (
    <g
      transform={`translate(${x} ${BELT_Y})`}
      className={`${styles.station} ${styles[status.toLowerCase()]} ${selected ? styles.selected : ''}`}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${unit.name}: ${STATUS_LABEL[status]}`}
      onClick={() => onSelect(unit.id)}
      onKeyDown={onKey}
    >
      <rect x="-70" y="-120" width="140" height="262" rx="14" className={styles.hitArea} />
      <ellipse cx="0" cy="-50" rx="62" ry="58" className={styles.halo} />
      {unit.type === 'OVEN' && running && (
        <circle
          cx="0"
          cy="-56"
          r="60"
          fill="url(#lw-glow)"
          style={{ opacity: Math.min(heatOf(state, unit.channels), 1.2) * 0.35 }}
        />
      )}
      <Glyph intensity={intensityOf(state, unit.channels)} heat={heatOf(state, unit.channels)} running={running} />

      <g transform="translate(0 36)">
        <text className={styles.name} textAnchor="middle">
          {unit.name}
        </text>
        <text y="18" className={styles.status} textAnchor="middle">
          {STATUS_LABEL[status]}
        </text>
        {unit.channels.slice(0, 2).map((channel, i) => (
          <text key={channel.metric} y={40 + i * 17} className={styles.value} textAnchor="middle">
            {formatNumber(state?.values[channel.metric], channel.nominal < 10 ? 2 : 1)}
            <tspan className={styles.unitLabel}> {channel.unit}</tspan>
          </text>
        ))}
        {history && (
          <path d={sparklinePath(history.slice(-60), 96, 18)} transform="translate(-48 76)" className={styles.spark} />
        )}
      </g>
    </g>
  );
}
