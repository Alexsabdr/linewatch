import type { CSSProperties } from 'react';
import type { UnitType } from '@/shared/api/schemas';
import styles from './LineScheme.module.css';

export interface GlyphProps {
  /** 0..1 how hard the unit works: drives animation speed and glow. */
  intensity: number;
  /** 0..1 heat relative to the warning limit: only the oven and the press use it. */
  heat: number;
  running: boolean;
}

const speedVar = (base: number, intensity: number): CSSProperties =>
  ({ '--speed': `${(base / Math.max(intensity, 0.15)).toFixed(2)}s` }) as CSSProperties;

function Feeder({ intensity, running }: GlyphProps) {
  return (
    <g>
      <path d="M-34 -78 H34 L14 -38 H-14 Z" className={styles.metal} />
      <rect x="-10" y="-38" width="20" height="14" className={styles.metalDark} />
      {running &&
        [0, 1, 2].map((i) => (
          <circle
            key={i}
            cx={-4 + i * 4}
            cy="-22"
            r="2.2"
            className={styles.granule}
            style={{ ...speedVar(0.9, intensity), animationDelay: `${i * 0.3}s` }}
          />
        ))}
    </g>
  );
}

function Press({ intensity, heat, running }: GlyphProps) {
  return (
    <g>
      <rect x="-36" y="-92" width="72" height="10" rx="2" className={styles.metal} />
      <rect x="-36" y="-92" width="8" height="70" className={styles.metal} />
      <rect x="28" y="-92" width="8" height="70" className={styles.metal} />
      <g className={running ? styles.piston : undefined} style={speedVar(1.6, intensity)}>
        <rect x="-4" y="-82" width="8" height="22" className={styles.metalDark} />
        <rect x="-22" y="-60" width="44" height="12" rx="2" className={styles.metal} />
      </g>
      <rect x="-26" y="-30" width="52" height="8" className={styles.metalDark} style={{ opacity: 0.6 + heat * 0.4 }} />
    </g>
  );
}

function Oven({ heat }: GlyphProps) {
  return (
    <g>
      <rect x="-46" y="-88" width="92" height="66" rx="6" className={styles.metal} />
      <rect x="-36" y="-76" width="72" height="42" rx="3" className={styles.ovenWindow} />
      <rect
        x="-36"
        y="-76"
        width="72"
        height="42"
        rx="3"
        className={styles.ovenGlow}
        style={{ opacity: 0.25 + Math.min(heat, 1.2) * 0.6 }}
      />
      {[-20, 0, 20].map((x, i) => (
        <path
          key={x}
          d={`M${x} -40 q 4 -8 0 -16 q -4 -8 0 -16`}
          className={styles.shimmer}
          style={{ animationDelay: `${i * 0.4}s` }}
        />
      ))}
      <rect x="-4" y="-98" width="8" height="10" className={styles.metalDark} />
    </g>
  );
}

function Cooler({ intensity, running }: GlyphProps) {
  return (
    <g>
      <rect x="-40" y="-90" width="80" height="68" rx="8" className={styles.metal} />
      <circle cx="0" cy="-56" r="26" className={styles.metalDark} />
      <g transform="translate(0 -56)">
        <g className={running ? styles.fan : undefined} style={speedVar(1.2, intensity)}>
          {[0, 90, 180, 270].map((angle) => (
            <path
              key={angle}
              d="M0 0 C 6 -8, 16 -18, 4 -22 C -2 -16, -2 -8, 0 0"
              transform={`rotate(${angle})`}
              className={styles.blade}
            />
          ))}
          <circle r="4" className={styles.metal} />
        </g>
      </g>
    </g>
  );
}

function Conveyor({ intensity, running }: GlyphProps) {
  return (
    <g>
      {[-30, -10, 10, 30].map((x) => (
        <g key={x} transform={`translate(${x} -40)`}>
          <circle r="9" className={styles.metal} />
          <line
            x1="-7"
            x2="7"
            className={`${styles.spoke} ${running ? styles.roller : ''}`}
            style={speedVar(0.8, intensity)}
          />
        </g>
      ))}
      <rect x="-42" y="-54" width="84" height="5" rx="2" className={styles.metalDark} />
    </g>
  );
}

function Packer({ intensity, running }: GlyphProps) {
  return (
    <g>
      <rect x="-38" y="-94" width="76" height="12" rx="3" className={styles.metal} />
      <g className={running ? styles.arm : undefined} style={speedVar(2.2, intensity)}>
        <rect x="-3" y="-82" width="6" height="30" className={styles.metalDark} />
        <path d="M-12 -52 h24 l-4 8 h-16 z" className={styles.metal} />
      </g>
      {[0, 1, 2].map((i) => (
        <rect key={i} x={20} y={-34 - i * 12} width="16" height="11" rx="1.5" className={styles.box} />
      ))}
    </g>
  );
}

export const GLYPHS: Record<UnitType, (props: GlyphProps) => React.JSX.Element> = {
  FEEDER: Feeder,
  PRESS: Press,
  OVEN: Oven,
  COOLER: Cooler,
  CONVEYOR: Conveyor,
  PACKER: Packer,
};
