import type { OcEvent, Venue } from '../../src/data/types';
import record from './record.json';

/**
 * The Archive as it stood on December 22, 2026 (50 performances in 30 places), kept still. Tests of how
 * the chart, the map and the counts read it use this copy, so adding a performance to events.ts never
 * breaks them. Tests of the data itself, and of the built site, read src/data.
 */
export const events = record.events as OcEvent[];
export const venues = record.venues as Venue[];
