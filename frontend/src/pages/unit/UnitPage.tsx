import { useMemo } from 'react';
import { Link, useOutletContext, useParams } from 'react-router';
import type { LayoutContext } from '@/shared/lib/layoutContext';
import { useTelemetry } from '@/entities/telemetry/store';
import { Card, Empty } from '@/shared/ui';
import { IncidentsTable } from '@/widgets/incidents-table/IncidentsTable';
import { UnitPanel } from '@/widgets/unit-panel/UnitPanel';

export default function UnitPage() {
  const { unitId = '' } = useParams();
  const { theme } = useOutletContext<LayoutContext>();
  const exists = useTelemetry((s) => s.units.some((u) => u.id === unitId));
  const filter = useMemo(() => ({ unitId }), [unitId]);

  if (!exists) {
    return (
      <Empty>
        Узел «{unitId}» не найден. <Link to="/">На обзор линии</Link>
      </Empty>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <Card>
        <UnitPanel unitId={unitId} theme={theme} />
      </Card>
      <Card title="Инциденты узла" flush>
        <div style={{ height: 420 }}>
          <IncidentsTable filter={filter} />
        </div>
      </Card>
    </div>
  );
}
