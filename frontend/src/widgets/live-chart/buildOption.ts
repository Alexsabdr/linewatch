import type { EChartsCoreOption } from '@/shared/ui/chart/echarts';
import type { Channel, Point } from '@/shared/api/schemas';
import { formatNumber, formatTime } from '@/shared/lib/format';

export interface ChartColors {
  line: string;
  warning: string;
  danger: string;
  text: string;
  grid: string;
}

/**
 * Chart option for one channel: the signal, dashed limit lines and a shaded band of the normal range.
 * Animation is off: with updates twice a second it only adds lag and CPU load.
 */
export function buildChannelOption(channel: Channel, points: readonly Point[], colors: ChartColors): EChartsCoreOption {
  const limits = [
    { value: channel.warnHigh, color: colors.warning, name: 'Предупр.' },
    { value: channel.warnLow, color: colors.warning, name: 'Предупр.' },
    { value: channel.critHigh, color: colors.danger, name: 'Авария' },
    { value: channel.critLow, color: colors.danger, name: 'Авария' },
  ].filter((l): l is { value: number; color: string; name: string } => l.value !== null);

  const values = points.map((p) => p.v);
  const bounds = [...values, ...limits.map((l) => l.value)];
  const min = Math.min(...bounds);
  const max = Math.max(...bounds);
  const pad = (max - min) * 0.08 || 1;

  return {
    animation: false,
    grid: { left: 48, right: 16, top: 12, bottom: 24 },
    tooltip: {
      trigger: 'axis',
      valueFormatter: (v: unknown) => `${formatNumber(Number(v), 2)} ${channel.unit}`,
    },
    xAxis: {
      type: 'category',
      data: points.map((p) => formatTime(p.t)),
      boundaryGap: false,
      axisLabel: { color: colors.text, hideOverlap: true },
      axisLine: { lineStyle: { color: colors.grid } },
    },
    yAxis: {
      type: 'value',
      min: Math.floor((min - pad) * 10) / 10,
      max: Math.ceil((max + pad) * 10) / 10,
      axisLabel: { color: colors.text },
      splitLine: { lineStyle: { color: colors.grid } },
    },
    series: [
      {
        type: 'line',
        data: values,
        showSymbol: false,
        lineStyle: { width: 1.6, color: colors.line },
        markLine: {
          silent: true,
          symbol: 'none',
          label: { show: false },
          data: limits.map((l) => ({ yAxis: l.value, lineStyle: { color: l.color, type: 'dashed', width: 1 } })),
        },
        markArea:
          channel.warnHigh !== null
            ? {
                silent: true,
                itemStyle: { color: 'rgba(148, 163, 184, 0.06)' },
                data: [[{ yAxis: channel.warnLow ?? min - pad }, { yAxis: channel.warnHigh }]],
              }
            : undefined,
      },
    ],
  };
}
