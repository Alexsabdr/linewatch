import { FilterBar } from '@/features/incident-filters/FilterBar';
import { useIncidentFilter } from '@/features/incident-filters/useIncidentFilter';
import { Card } from '@/shared/ui';
import { IncidentsTable } from '@/widgets/incidents-table/IncidentsTable';
import styles from './IncidentsPage.module.css';

export default function IncidentsPage() {
  const { filter } = useIncidentFilter();
  return (
    <div className={styles.page}>
      <FilterBar />
      <Card title="Журнал инцидентов" flush className={styles.table}>
        <IncidentsTable filter={filter} />
      </Card>
    </div>
  );
}
