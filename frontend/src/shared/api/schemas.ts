import { z } from 'zod';

// Mirrors the backend contract. Every message from the network is parsed with these schemas,
// so a contract mismatch shows up as one clear error instead of `undefined` deep in a component.

export const metricTypeSchema = z.enum(['TEMPERATURE', 'VIBRATION', 'PRESSURE', 'SPEED']);
export const unitTypeSchema = z.enum(['FEEDER', 'PRESS', 'OVEN', 'COOLER', 'CONVEYOR', 'PACKER']);
export const unitStatusSchema = z.enum(['OK', 'WARNING', 'CRITICAL', 'OFFLINE']);
export const severitySchema = z.enum(['WARNING', 'CRITICAL']);
export const incidentStatusSchema = z.enum(['OPEN', 'ACKNOWLEDGED', 'RESOLVED']);
export const incidentKindSchema = z.enum(['THRESHOLD', 'ANOMALY']);

export const channelSchema = z.object({
  metric: metricTypeSchema,
  unit: z.string(),
  nominal: z.number(),
  warnLow: z.number().nullable(),
  warnHigh: z.number().nullable(),
  critLow: z.number().nullable(),
  critHigh: z.number().nullable(),
});

export const unitSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: unitTypeSchema,
  position: z.number().int(),
  channels: z.array(channelSchema),
});

export const unitStateSchema = z.object({
  unitId: z.string(),
  status: unitStatusSchema,
  values: z.partialRecord(metricTypeSchema, z.number()),
});

export const lineSnapshotSchema = z.object({
  at: z.string(),
  units: z.array(unitStateSchema),
  openIncidents: z.number().int(),
});

export const incidentSchema = z.object({
  id: z.number().int(),
  unitId: z.string(),
  metric: metricTypeSchema,
  kind: incidentKindSchema,
  severity: severitySchema,
  status: incidentStatusSchema,
  message: z.string(),
  triggerValue: z.number(),
  createdAt: z.string(),
  acknowledgedAt: z.string().nullable(),
  acknowledgedBy: z.string().nullable(),
  resolvedAt: z.string().nullable(),
  version: z.number().int(),
});

export const incidentPageSchema = z.object({
  items: z.array(incidentSchema),
  page: z.number().int(),
  size: z.number().int(),
  total: z.number().int(),
});

export const incidentStatsSchema = z.object({
  open: z.number(),
  acknowledged: z.number(),
  lastDayTotal: z.number(),
  lastDayBySeverity: z.partialRecord(severitySchema, z.number()),
  lastDayByUnit: z.record(z.string(), z.number()),
  lastDayHourly: z.record(z.string(), z.array(z.number()).length(24)),
});

export const pointSchema = z.object({ t: z.string(), v: z.number() });

export const streamMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('snapshot'), snapshot: lineSnapshotSchema }),
  z.object({
    type: z.literal('incident'),
    change: z.enum(['OPENED', 'ESCALATED', 'ACKNOWLEDGED', 'RESOLVED']),
    incident: incidentSchema,
  }),
]);

export type MetricType = z.infer<typeof metricTypeSchema>;
export type UnitType = z.infer<typeof unitTypeSchema>;
export type UnitStatus = z.infer<typeof unitStatusSchema>;
export type Severity = z.infer<typeof severitySchema>;
export type IncidentStatus = z.infer<typeof incidentStatusSchema>;
export type IncidentKind = z.infer<typeof incidentKindSchema>;
export type Channel = z.infer<typeof channelSchema>;
export type Unit = z.infer<typeof unitSchema>;
export type UnitState = z.infer<typeof unitStateSchema>;
export type LineSnapshot = z.infer<typeof lineSnapshotSchema>;
export type Incident = z.infer<typeof incidentSchema>;
export type IncidentPage = z.infer<typeof incidentPageSchema>;
export type IncidentStats = z.infer<typeof incidentStatsSchema>;
export type Point = z.infer<typeof pointSchema>;
export type StreamMessage = z.infer<typeof streamMessageSchema>;
