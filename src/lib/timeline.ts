import type { Milestone, OcEvent, Venue } from '../data/types';
import { pastConfirmed, performances } from './archive';

export interface TimelineEntry {
  /** 'YYYY' or 'YYYY-MM-DD', as in the data. */
  date: string;
  title: string;
  /** Milestone detail. Event entries are described from their venue by the page. */
  detail?: string;
  event?: OcEvent;
  /** On or after today: shown as planned or coming up, never as done. */
  upcoming?: boolean;
  /** A milestone that came after this date: it sorts just after it (entrySortKey). */
  after?: string;
}

/** A bare 'YYYY' sorts as the first day of that year (R3). */
export function timelineSortKey(date: string): string {
  return date.length === 4 ? `${date}-01-01` : date;
}

/**
 * Where an entry sorts: its own date, or just after the date it came after when that is later
 * ("~" sorts after the whole of that day's key, before the next day).
 */
export function entrySortKey(entry: Pick<TimelineEntry, 'date' | 'after'>): string {
  const own = timelineSortKey(entry.date);
  const after = entry.after ? `${timelineSortKey(entry.after)}~` : '';
  return after > own ? after : own;
}

const oldest = (list: OcEvent[]) => list.reduce<OcEvent | undefined>((a, e) => (!a || e.date < a.date ? e : a), undefined);

/**
 * The Our Story timeline: milestones, the "firsts" the archive proves (first performance, first
 * hospital performance, first mentorship session) and featured events, oldest first.
 * Past tentative events are left off (R40); an event appears once even if it is also a first.
 */
export function timeline(milestones: Milestone[], events: OcEvent[], venues: Venue[], today: string): TimelineEntry[] {
  const venueType = new Map(venues.map((v) => [v.id, v.venueType]));
  const perf = performances(events, today);
  const firstPerformance = oldest(perf);
  const firsts: [string, OcEvent | undefined][] = [
    ['First performance', firstPerformance],
    ['First hospital performance on record', oldest(perf.filter((e) => venueType.get(e.venueId) === 'hospital'))],
    ['First Music Mentorship session', oldest(pastConfirmed(events, today).filter((e) => e.type === 'mentorship'))],
  ];

  const entries: TimelineEntry[] = milestones.map((m) => ({
    date: m.date,
    title: m.title,
    detail: m.detail,
    ...(m.after === 'first-performance' && firstPerformance ? { after: firstPerformance.date } : {}),
  }));
  const seen = new Set<string>();
  for (const [title, e] of firsts) {
    if (!e || seen.has(e.id)) continue;
    seen.add(e.id);
    entries.push({ date: e.date, title, event: e });
  }
  for (const e of events) {
    if (!e.featured || seen.has(e.id)) continue;
    if (e.status === 'tentative' && e.date < today) continue;
    seen.add(e.id);
    entries.push({ date: e.date, title: e.title, event: e, upcoming: e.date >= today || undefined });
  }

  // Stable sort: on the same key, milestones (listed first) stay ahead of events.
  return entries
    .map((entry, i) => ({ entry, i, key: entrySortKey(entry) }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : a.i - b.i))
    .map(({ entry }) => entry);
}
