import { useMemo } from 'react';
import type { ChartColors } from './buildOption';

/** Reads chart colors from CSS variables, so charts follow the active theme. */
export function useChartColors(theme: string): ChartColors {
  return useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    const read = (name: string) => css.getPropertyValue(name).trim();
    return {
      line: read('--accent'),
      warning: read('--warning'),
      danger: read('--danger'),
      text: read('--text-muted'),
      grid: read('--border'),
    };
    // The theme is a dependency on purpose: it changes the CSS variables read above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);
}
