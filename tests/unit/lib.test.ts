import { describe, it, expect } from 'vitest';
import type { OcEvent, Venue, Partner, Stat } from '../../src/data/types';
import { formatDate, shortMonthDay, yearOf, siteToday } from '../../src/lib/dates';
import { pastConfirmed, performances, upcoming, latest, groupByYear, eventMeta, venuePlace, venueAddress, eventAddress, nextConcert } from '../../src/lib/archive';
import { resolveStats, statById, statErrors } from '../../src/lib/stats';
import { launchIssues } from '../../src/lib/readiness';

const today = '2026-11-08';
const ev = (id: string, date: string, venueId: string, o: Partial<OcEvent> = {}): OcEvent => ({
  id, title: id, date, venueId, type: 'community', status: 'confirmed', ...o,
});
const venues: Venue[] = [
  { id: 'a', name: 'A', city: 'X', state: 'FL', venueType: 'senior-living' },
  { id: 'b', name: 'B', city: 'X', state: 'FL', venueType: 'senior-living' },
];
const events: OcEvent[] = [
  ev('e-dec', '2026-12-08', 'a', { status: 'tentative' }),
  ev('e-sep', '2026-09-21', 'a', { status: 'tentative' }),
  ev('e-aug', '2026-08-08', 'b', { raised: 8500 }),
  ev('e-apr', '2026-04-11', 'a', { raised: 5000 }),
  ev('e-mar', '2026-03-21', 'a'),
  ev('e-old', '2025-05-01', 'b'),
  ev('e-older', '2024-05-01', 'a', { raised: 999 }),
];
const partners = [{ id: 'ann-storck' }, { id: 'imagina' }] as Partner[];

describe('dates', () => {
  it('formats dates', () => {
    expect(formatDate('2022-11-25')).toBe('November\u00a025,\u00a02022'); // one line, always
    expect(formatDate('2022')).toBe('2022');
  });
  it('shortens a date to its month and day for a row under its year', () => {
    expect(shortMonthDay('2022-11-25')).toBe('Nov\u00a025');
    expect(shortMonthDay('2026-06-08')).toBe('Jun\u00a08');
    expect(() => shortMonthDay('2022')).toThrow(); // never an empty date
  });
  it('yearOf accepts both forms', () => {
    expect(yearOf('2022')).toBe(2022);
    expect(yearOf('2022-11-25')).toBe(2022);
  });
  it('siteToday honors SITE_TODAY and otherwise returns ISO', () => {
    const prev = process.env.SITE_TODAY;
    process.env.SITE_TODAY = '2030-01-02';
    expect(siteToday()).toBe('2030-01-02');
    delete process.env.SITE_TODAY;
    expect(siteToday()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    if (prev !== undefined) process.env.SITE_TODAY = prev;
  });
});

describe('archive', () => {
  it('upcoming includes tentative Dec 8 and excludes Sep 21', () => {
    const ids = upcoming(events, today).map((e) => e.id);
    expect(ids).toContain('e-dec');
    expect(ids).not.toContain('e-sep');
  });
  it('upcoming drops the Dec 8 event once it has passed', () => {
    expect(upcoming(events, '2026-12-09').map((e) => e.id)).not.toContain('e-dec');
  });
  it('performances excludes mentorship sessions', () => {
    const withMentor = [...events, ev('e-mentor', '2026-08-22', 'b', { type: 'mentorship' })];
    expect(pastConfirmed(withMentor, today).map((e) => e.id)).toContain('e-mentor');
    expect(performances(withMentor, today).map((e) => e.id)).toEqual(['e-aug', 'e-apr', 'e-mar', 'e-old', 'e-older']);
  });

  it('the performances stat does not count a mentorship session', () => {
    const withMentor = [...events, ev('e-mentor', '2026-08-22', 'b', { type: 'mentorship' })];
    const list = resolveStats([stat({ id: 'performances', value: 50, display: '50+', derivedFrom: 'performances' })], withMentor, partners, today);
    expect(statById(list, 'performances').derivedCount).toBe(5);
  });

  it('pastConfirmed is confirmed, past, newest first', () => {
    expect(pastConfirmed(events, today).map((e) => e.id)).toEqual(['e-aug', 'e-apr', 'e-mar', 'e-old', 'e-older']);
  });
  it('latest returns the newest past confirmed', () => {
    expect(latest(events, today, 2).map((e) => e.id)).toEqual(['e-aug', 'e-apr']);
  });
  it('groupByYear puts 2026 first, newest first within', () => {
    const g = groupByYear(events);
    expect(g.map((x) => x.year)).toEqual([2026, 2025, 2024]);
    expect(g[0].events[0].id).toBe('e-dec');
  });
  // The two dots at the top of the Archive are concerts. Mentorship sessions recur, so one will
  // soon be the latest past event or the next one: neither may stand in for a concert.
  describe('the next concert, never a mentorship session', () => {
    const mixed = [
      ev('c-past', '2026-10-01', 'a'),
      ev('m-past', '2026-11-20', 'b', { type: 'mentorship' }),
      ev('m-next', '2026-12-01', 'b', { type: 'mentorship' }),
      ev('c-next', '2026-12-08', 'a', { status: 'tentative' }),
    ];
    const now = '2026-11-28';
    it('next up skips an earlier mentorship session', () => {
      expect(upcoming(mixed, now)[0].id).toBe('m-next');
      expect(nextConcert(mixed, now)?.id).toBe('c-next');
    });
    it('is undefined when there is no such concert', () => {
      const sessions = mixed.filter((e) => e.type === 'mentorship');
      expect(nextConcert(sessions, now)).toBeUndefined();
    });
  });
});

const stat = (o: Partial<Stat> & { id: string }): Stat => ({
  label: o.id, display: '0', value: 0, asOf: '2026-09-10', ...o,
});

describe('eventMeta', () => {
  it('names the venue and city, then money raised and the livestream, joined with commas', () => {
    const e = ev('x', '2026-08-08', 'a', { raised: 8500, livestream: true });
    expect(eventMeta(e, { id: 'a', name: 'Taft Street Baptist Church', city: 'Hollywood', state: 'FL', venueType: 'church' }))
      .toBe('Taft Street Baptist Church, Hollywood, $8,500+ raised, livestreamed to León');
  });
  it('does not repeat a city the venue name already ends with', () => {
    const e = ev('x', '2026-08-22', 'm', { type: 'mentorship' });
    expect(eventMeta(e, { id: 'm', name: 'Music Mentorship, Fort Lauderdale', city: 'Fort Lauderdale', state: 'FL', venueType: 'community' }))
      .toBe('Music Mentorship, Fort Lauderdale');
  });
  it('copes with an unknown venue', () => {
    expect(eventMeta(ev('x', '2026-01-01', 'zz', { raised: 5000 }), undefined)).toBe('$5,000+ raised');
  });
});

describe('venuePlace (M9)', () => {
  it('adds the city unless the venue name already ends with it', () => {
    expect(venuePlace({ id: 'a', name: 'Ann Storck Center', city: 'Fort Lauderdale', state: 'FL', venueType: 'disability-care' })).toBe('Ann Storck Center, Fort Lauderdale');
    expect(venuePlace({ id: 'm', name: 'Music Mentorship, Fort Lauderdale', city: 'Fort Lauderdale', state: 'FL', venueType: 'community' })).toBe('Music Mentorship, Fort Lauderdale');
  });
});

describe('the address beside a title in the Archive (Leonardo, 2026-12-23)', () => {
  const villa = { id: 'cv', name: 'Celebration Villa of Deer Creek', city: 'Deerfield Beach', state: 'FL' as const, address: '2403 W Hillsboro Blvd, Deerfield Beach, FL 33442', venueType: 'senior-living' as const };
  const church = { id: 'ch', name: 'Taft Street Baptist Church', city: 'Hollywood', state: 'FL' as const, address: '7241 Taft St, Hollywood, FL', venueType: 'church' as const };
  it('is the street address without its ZIP code, or city and state when there is none', () => {
    expect(venueAddress(villa)).toBe('2403 W Hillsboro Blvd, Deerfield Beach, FL');
    expect(venueAddress({ ...villa, address: undefined })).toBe('Deerfield Beach, FL');
  });
  it('does not repeat a name the title already has', () => {
    expect(eventAddress({ title: 'Celebration Villa of Deer Creek Concert' }, villa)).toBe('2403 W Hillsboro Blvd, Deerfield Beach, FL');
  });
  it('names the place first when the title does not', () => {
    expect(eventAddress({ title: 'Music Mentorship Session' }, church)).toBe('Taft Street Baptist Church, 7241 Taft St, Hollywood, FL');
  });
  it('writes a place known only by its street once, and a session on a video call as Online', () => {
    const street = { ...church, name: '23160 Sandalfoot Plaza Dr', address: '23160 Sandalfoot Plaza Dr, Boca Raton, FL' };
    expect(eventAddress({ title: 'Music Mentorship Session' }, street)).toBe('23160 Sandalfoot Plaza Dr, Boca Raton, FL');
    const online = { ...church, name: 'Online', address: 'Online', venueType: 'online' as const };
    expect(eventAddress({ title: 'Remote Music Mentorship Session' }, online)).toBe('Online');
  });
  it('never shows a stand-in name', () => {
    expect(eventAddress({ title: 'An Anniversary' }, { ...church, placeholder: true })).toBe('7241 Taft St, Hollywood, FL');
  });
});

describe('stats', () => {
  const list = resolveStats(
    [
      stat({ id: 'performances', value: 50, display: '50+', derivedFrom: 'performances' }),
      stat({ id: 'venues', value: 1, derivedFrom: 'venues' }),
      stat({ id: 'partners', value: 1, derivedFrom: 'partners' }),
      stat({ id: 'raised2026', value: 1, display: 'x', derivedFrom: 'raised2026' }),
      stat({ id: 'reached', value: 3000, display: '3,000+' }),
    ],
    events, partners, today,
  );
  it('derives values', () => {
    expect(statById(list, 'raised2026').display).toBe('$13,500+');
    expect(statById(list, 'raised2026').value).toBe(13500);
    expect(statById(list, 'performances').derivedCount).toBe(pastConfirmed(events, today).length);
    expect(statById(list, 'venues').derivedCount).toBe(2);
    expect(statById(list, 'partners').derivedCount).toBe(2);
    expect(statById(list, 'reached').display).toBe('3,000+');
    expect(statById(list, 'reached').derivedCount).toBeUndefined();
  });
  it('statById throws on missing id', () => {
    expect(() => statById(list, 'nope')).toThrow();
  });
  it('statErrors flags declared below derived only', () => {
    const mk = (value: number): any[] => [{ ...stat({ id: 'p', value }), derivedCount: 5 }];
    expect(statErrors(mk(4)).length).toBe(1);
    expect(statErrors(mk(5))).toEqual([]);
    expect(statErrors(mk(6))).toEqual([]);
    // "50+" is true of 54 performances, and out of date at 60.
    const plus = (derivedCount: number): any[] => [{ ...stat({ id: 'p', value: 50, display: '50+' }), derivedCount }];
    expect(statErrors(plus(59))).toEqual([]);
    expect(statErrors(plus(60)).length).toBe(1);
  });
});

describe('launchIssues', () => {
  const decisions: any = { a: 1, b: false, c: 'x' };
  const visit: any = { a: 'x' };
  const join: any = { a: 'x' };
  it('is empty for a filled fixture', () => {
    const clean = events.filter((e) => e.id !== 'e-sep');
    expect(launchIssues({ events: clean, venues, decisions, visit, join, today })).toEqual([]);
  });
  it('reports each placeholder venue (I6)', () => {
    const clean = events.filter((e) => e.id !== 'e-sep');
    const withPlaceholders: Venue[] = [
      ...venues,
      { id: 'p1', name: 'Some 15th Anniversary venue', city: 'Boca Raton', state: 'FL', venueType: 'community', placeholder: true },
      { id: 'p2', name: 'A Festival', city: 'South Florida', state: 'FL', venueType: 'festival', placeholder: true },
    ];
    const issues = launchIssues({ events: clean, venues: withPlaceholders, decisions, visit, join, today });
    expect(issues.length).toBe(2);
    expect(issues[0]).toContain('venue p1');
    expect(issues[0]).toContain('Some 15th Anniversary venue');
    expect(issues[1]).toContain('venue p2');
    expect(issues[1]).toContain('South Florida');
  });
  it('reports each pending kind', () => {
    const issues = launchIssues({
      events: [...events, ev('t-past', '2026-01-01', 'a', { status: 'tentative' })],
      venues,
      decisions: { a: null, b: 2 } as any,
      visit: { x: null } as any,
      join: { y: null } as any,
      today,
    });
    const text = issues.join('\n');
    expect(text).toContain('t-past');
    expect(text).toContain('decisions.a');
    expect(text).not.toContain('decisions.b');
    expect(text).toContain('visit.x');
    expect(text).toContain('join.y');
  });
});
