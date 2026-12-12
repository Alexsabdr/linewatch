import { useMemo } from 'react';
import { channelId, useTelemetry } from '@/entities/telemetry/store';
import { METRIC_LABEL } from '@/entities/telemetry/thresholds';
import type { Channel } from '@/shared/api/schemas';
import { EChart } from '@/shared/ui/chart/EChart';
import { buildChannelOption } from './buildOption';
import { useChartColors } from './useChartColors';

interface LiveChartProps {
  unitId: string;
  channel: Channel;
  theme: string;
  height?: number;
}

/** A chart that follows one channel: subscribes only to that channel's window in the store. */
export function LiveChart({ unitId, channel, theme, height }: LiveChartProps) {
  const points = useTelemetry((s) => s.history[channelId(unitId, channel.metric)]);
  const colors = useChartColors(theme);
  const option = useMemo(() => buildChannelOption(channel, points ?? [], colors), [channel, points, colors]);
  return <EChart option={option} height={height} ariaLabel={`${METRIC_LABEL[channel.metric]}: график`} />;
}
