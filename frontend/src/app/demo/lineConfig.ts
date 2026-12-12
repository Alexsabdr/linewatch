import type { Channel, MetricType, Unit, UnitType } from '@/shared/api/schemas';

const UNIT_OF: Record<MetricType, string> = {
  TEMPERATURE: '°C',
  VIBRATION: 'мм/с',
  PRESSURE: 'бар',
  SPEED: 'шт/мин',
};

type Limits = [
  nominal: number,
  warnLow: number | null,
  warnHigh: number | null,
  critLow: number | null,
  critHigh: number | null,
];

function channel(metric: MetricType, [nominal, warnLow, warnHigh, critLow, critHigh]: Limits): Channel {
  return { metric, unit: UNIT_OF[metric], nominal, warnLow, warnHigh, critLow, critHigh };
}

function unit(id: string, name: string, type: UnitType, position: number, channels: Channel[]): Unit {
  return { id, name, type, position, channels };
}

/** The same line as the backend seed migration, so the demo looks exactly like the real system. */
export const DEMO_LINE: Unit[] = [
  unit('feeder-1', 'Питатель сырья', 'FEEDER', 1, [
    channel('SPEED', [120, 90, 150, 60, 170]),
    channel('VIBRATION', [2.5, null, 6, null, 9]),
  ]),
  unit('press-1', 'Гидравлический пресс', 'PRESS', 2, [
    channel('PRESSURE', [180, 150, 210, 130, 230]),
    channel('TEMPERATURE', [55, null, 75, null, 90]),
    channel('VIBRATION', [3.5, null, 7, null, 11]),
  ]),
  unit('oven-1', 'Печь обжига', 'OVEN', 3, [
    channel('TEMPERATURE', [850, 800, 900, 760, 940]),
    channel('PRESSURE', [1.2, 0.9, 1.6, 0.7, 1.9]),
  ]),
  unit('cooler-1', 'Охладитель', 'COOLER', 4, [
    channel('TEMPERATURE', [40, null, 60, null, 75]),
    channel('SPEED', [118, 90, 150, 60, 170]),
  ]),
  unit('conveyor-1', 'Ленточный конвейер', 'CONVEYOR', 5, [
    channel('SPEED', [118, 90, 150, 60, 170]),
    channel('VIBRATION', [1.8, null, 5, null, 8]),
  ]),
  unit('packer-1', 'Упаковочный автомат', 'PACKER', 6, [
    channel('SPEED', [116, 90, 150, 60, 170]),
    channel('TEMPERATURE', [35, null, 55, null, 70]),
  ]),
];
