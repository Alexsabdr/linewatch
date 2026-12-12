import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { patchIncident } from '@/entities/incident/cache';
import { channelId, useTelemetry } from '@/entities/telemetry/store';
import { playAlarm } from '@/features/alarm-sound/alarmSound';
import { backend } from '@/shared/api';

/**
 * Connects the live stream to the app state: snapshots go to the telemetry store, incident changes
 * update the event feed and every cached journal page, new alarms sound.
 */
export function useLiveStream(): void {
  const client = useQueryClient();

  useEffect(() => {
    const store = useTelemetry.getState();
    // Sparklines and charts start with the recent window instead of filling up from empty.
    for (const unit of store.units) {
      for (const channel of unit.channels) {
        void backend()
          .getRecent(unit.id, channel.metric)
          .then((points) => store.seedHistory(channelId(unit.id, channel.metric), points))
          .catch(() => undefined);
      }
    }
    // The event feed starts with the latest journal entries, not empty.
    void backend()
      .getIncidents({}, 0, 15)
      .then((page) => [...page.items].reverse().forEach(store.applyIncident))
      .catch(() => undefined);
    void backend()
      .getState()
      .then(store.applySnapshot)
      .catch(() => undefined);

    return backend().subscribe({
      onStatus: store.setConnection,
      onMessage: (message) => {
        if (message.type === 'snapshot') {
          store.applySnapshot(message.snapshot);
          return;
        }
        const { incident, change } = message;
        store.applyIncident(incident);
        patchIncident(client, incident);
        if (incident.severity === 'CRITICAL' && (change === 'OPENED' || change === 'ESCALATED')) playAlarm();
      },
    });
  }, [client]);
}
