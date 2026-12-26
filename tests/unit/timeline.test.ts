import { describe, expect, it } from 'vitest';
import type { Milestone, OcEvent, Venue } from '../../src/data/types';
import { entrySortKey, timeline, timelineSortKey } from '../../src/lib/timeline';

const today = '2026-11-08';
const ev = (id: string, date: string, venueId: string, o: Partial<OcEvent> = {}): OcEvent => ({
  id, title: id, date, venueId, type: 'community', status: 'confirmed', ...o,
});
const venues: Venue[] = [
  { id: 'home', name: 'Home', city: 'X', state: 'FL', venueType: 'senior-living' },
  { id: 'hosp', name: 'Hospital', city: 'Y', state: 'FL', venueType: 'hospital' },
  { id: 'room', name: 'Room', city: 'Z', state: 'FL', venueType: 'community' },
];
const milestones: Milestone[] = [
  { date: '2025', title: 'Busy year' },
  { date: '2022', title: 'Founded', after: 'first-performance' },
];
const events: OcEvent[] = [
  ev('future-tentative', '2026-12-08', 'home', { featured: true, status: 'tentative' }),
  ev('past-tentative', '2026-09-21', 'home', { featured: true, status: 'tentative' }),
  ev('mentor-2', '2026-09-01', 'room', { type: 'mentorship' }),
  ev('mentor-1', '2026-08-22', 'room', { type: 'mentorship' }),
  ev('benefit', '2026-04-11', 'room', { featured: true, type: 'benefit', raised: 5000 }),
  ev('plain', '2025-03-01', 'home'),
  ev('hosp-2', '2024-01-01', 'hosp'),
  ev('hosp-1', '2023-11-21', 'hosp', { featured: true }),
  ev('first', '2022-11-25', 'home'),
];

describe('timelineSortKey', () => {
  it('treats a bare year as the start of that year', () => {
    expect(timelineSortKey('2025')).toBe('2025-01-01');
    expect(timelineSortKey('2022-11-25')).toBe('2022-11-25');
  });
});

describe('entrySortKey', () => {
  it('sorts an entry that came after a date just after that day, before the next', () => {
    const key = entrySortKey({ date: '2022', after: '2022-11-25' });
    expect(key > '2022-11-25').toBe(true);
    expect(key < '2022-11-26').toBe(true);
  });

  it('keeps its own date when that is later than the one it came after', () => {
    expect(entrySortKey({ date: '2023-02-01', after: '2022-11-25' })).toBe('2023-02-01');
    expect(entrySortKey({ date: '2023' })).toBe('2023-01-01');
  });
});

describe('timeline', () => {
  const t = timeline(milestones, events, venues, today);
  const ids = t.map((e) => e.event?.id ?? e.title);

  it('merges milestones, firsts and featured events, oldest first', () => {
    expect(ids).toEqual(['first', 'Founded', 'hosp-1', 'Busy year', 'benefit', 'mentor-1', 'future-tentative']);
    const keys = t.map(entrySortKey);
    expect(keys).toEqual([...keys].sort());
  });

  it('names the derived firsts', () => {
    const byId = (id: string) => t.find((e) => e.event?.id === id)!;
    expect(byId('first').title).toBe('First performance');
    expect(byId('hosp-1').title).toBe('First hospital performance on record');
    expect(byId('mentor-1').title).toBe('First Music Mentorship session');
  });

  it('lists a featured event that is also a first only once', () => {
    expect(ids.filter((id) => id === 'hosp-1').length).toBe(1);
  });

  it('keeps featured events under their own titles', () => {
    expect(t.find((e) => e.event?.id === 'benefit')!.title).toBe('benefit');
  });

  it('leaves past tentative events off and marks upcoming ones', () => {
    expect(ids).not.toContain('past-tentative');
    const next = t.find((e) => e.event?.id === 'future-tentative')!;
    expect(next.upcoming).toBe(true);
    expect(t.filter((e) => e.upcoming).length).toBe(1);
  });

  it('lists the founding just after the first performance, still dated by its year', () => {
    const founded = t.find((e) => e.title === 'Founded')!;
    expect(ids.indexOf('Founded')).toBe(ids.indexOf('first') + 1);
    expect(founded.date).toBe('2022');
  });

  it('puts a year-only milestone before the events of that year', () => {
    const only = timeline([{ date: '2022', title: 'Year' }], [ev('first', '2022-11-25', 'home')], venues, today);
    expect(only.map((e) => e.event?.id ?? e.title)).toEqual(['Year', 'first']);
  });

  it('keeps a milestone that came after the first performance in place when there is none', () => {
    const none = timeline([{ date: '2022', title: 'Founded', after: 'first-performance' }], [], venues, today);
    expect(none.map((e) => e.title)).toEqual(['Founded']);
  });

  it('counts mentorship as a first session, never as a first performance', () => {
    const onlyMentorship = timeline([], [ev('m', '2020-01-01', 'room', { type: 'mentorship' }), ev('p', '2021-01-01', 'home')], venues, today);
    expect(onlyMentorship.find((e) => e.title === 'First performance')!.event!.id).toBe('p');
  });
});
