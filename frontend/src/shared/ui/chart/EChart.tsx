import { useEffect, useRef } from 'react';
import { echarts, type EChartsCoreOption } from './echarts';

interface EChartProps {
  option: EChartsCoreOption;
  height?: number;
  ariaLabel: string;
}

/**
 * Thin React wrapper: the chart instance is created once and only receives option updates, which is
 * what keeps a chart refreshing twice a second smooth. Resizes with its container.
 */
export function EChart({ option, height = 220, ariaLabel }: EChartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const instance = echarts.init(ref.current, undefined, { renderer: 'canvas' });
    chart.current = instance;
    const observer = new ResizeObserver(() => instance.resize());
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
      instance.dispose();
      chart.current = null;
    };
  }, []);

  useEffect(() => {
    chart.current?.setOption(option, { lazyUpdate: true });
  }, [option]);

  return <div ref={ref} style={{ height, width: '100%' }} role="img" aria-label={ariaLabel} />;
}
