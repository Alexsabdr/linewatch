import { useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import type { LayoutContext } from '@/shared/lib/layoutContext';
import { useTelemetry } from '@/entities/telemetry/store';
import { Card } from '@/shared/ui';
import { EventFeed } from '@/widgets/event-feed/EventFeed';
import { IncidentHeatmap } from '@/widgets/incident-heatmap/IncidentHeatmap';
import { KpiBar } from '@/widgets/kpi-bar/KpiBar';
import { LineScheme } from '@/widgets/line-scheme/LineScheme';
import { UnitPanel } from '@/widgets/unit-panel/UnitPanel';
import styles from './DashboardPage.module.css';

export default function DashboardPage() {
  const { theme } = useOutletContext<LayoutContext>();
  const firstUnit = useTelemetry((s) => s.units[2]?.id ?? s.units[0]?.id);
  const [selected, setSelected] = useState<string | undefined>();
  const unitId = selected ?? firstUnit;

  return (
    <div className={styles.page}>
      <KpiBar />
      <Card
        title="Мнемосхема линии"
        actions={<span className={styles.hint}>Нажмите на узел, чтобы открыть его показания</span>}
      >
        <LineScheme selectedId={unitId} onSelect={setSelected} />
      </Card>
      <div className={styles.main}>
        <Card title="Показания узла" actions={unitId && <Link to={`/units/${unitId}`}>Подробнее →</Link>}>
          {unitId && <UnitPanel unitId={unitId} theme={theme} compact />}
        </Card>
        <div className={styles.side}>
          <Card title="Лента событий" flush>
            <EventFeed />
          </Card>
          <Card title="Инциденты за сутки по часам">
            <IncidentHeatmap />
          </Card>
        </div>
      </div>
    </div>
  );
}
