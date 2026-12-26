import { describe, it, expect } from 'vitest';
import old from '../fixtures/old-site.json';
import { events } from '../../src/data/events';
import { venues } from '../../src/data/venues';
import { partners } from '../../src/data/partners';
import { people, teamSeats } from '../../src/data/people';
import photos from '../../src/data/photos.json';
import { stats } from '../../src/data/stats';
import { siteToday } from '../../src/lib/dates';
import { kindOf } from '../../src/lib/essay';
import { resolveStats, statErrors } from '../../src/lib/stats';

const byId = (id: string) => events.find((e) => e.id === id);

describe('events and venues', () => {
  it('has unique event ids in the ev-* format', () => {
    const ids = events.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^ev-[a-z0-9-]+$/);
  });

  it('has strict ISO dates that parse', () => {
    for (const e of events) {
      expect(e.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Number.isNaN(Date.parse(e.date))).toBe(false);
    }
  });

  it('references only venues and partners that exist', () => {
    const venueIds = new Set(venues.map((v) => v.id));
    const partnerIds = new Set(partners.map((p) => p.id));
    for (const e of events) {
      expect(venueIds.has(e.venueId), `${e.id} venue ${e.venueId}`).toBe(true);
      if (e.partnerId) expect(partnerIds.has(e.partnerId)).toBe(true);
    }
  });
});

describe('gallery coverage', () => {
  it('has an event for every ev-* group of the old gallery (pinned fixture)', () => {
    const galleryIds = old.galleryEventIds;
    expect(galleryIds.length).toBe(49);
    expect(galleryIds.length).toBeGreaterThan(0);
    const ids = new Set(events.map((e) => e.id));
    for (const id of galleryIds) expect(ids.has(id), id).toBe(true);
  });

  it('confirms La Posada, and The Carlisle photo group as its own visit on June 13, 2026 (Leonardo, 2026-11-30)', () => {
    expect(byId('ev-inn-nursing-center-at-laposad-performance-march-17-2026')?.status).toBe('confirmed');
    expect(byId('ev-inn-nursing-center-at-laposad-performance-march-17-2026')?.date).toBe('2026-03-17');
    expect(byId('ev-the-carlisle-palm-beach-performance')).toMatchObject({ status: 'confirmed', date: '2026-06-13' });
    expect(byId('ev-the-carlisle-palm-beach-concert-march-21-2026')).toMatchObject({ status: 'confirmed', date: '2026-03-21' });
  });

  it('types the first mentorship session as mentorship', () => {
    expect(byId('ev-music-mentorship-first-session-august-22-2026')?.type).toBe('mentorship');
  });
});

describe('status', () => {
  it('has nothing still to be confirmed: the December 8 concert happened (its photos, 2026-12-25)', () => {
    expect(events.filter((e) => e.status === 'tentative').map((e) => e.id)).toEqual([]);
  });

  it('names the same place the same way, but keeps a performance apart from a concert (Leonardo, 2026-12-25)', () => {
    // "Leave the ones that said performance, as performances are different than concerts." These three places have had both.
    const kinds = new Map<string, Set<string>>();
    for (const e of events) {
      const kind = /(Concert|Performance|Session)$/.exec(e.title)?.[1];
      expect(kind, e.title).toBeDefined();
      if (e.type === 'mentorship') expect(e.title).toMatch(/^(Remote )?Music Mentorship Session$/);
      if (['mentorship', 'benefit'].includes(e.type) || e.partnerId === 'imagina') continue;
      kinds.set(e.venueId, (kinds.get(e.venueId) ?? new Set()).add(kind!));
    }
    expect([...kinds].filter(([, k]) => k.size > 1).map(([v]) => v).sort()).toEqual(['aston-gardens-at-parkland-commons', 'the-atrium-at-boca-raton', 'the-carlisle-palm-beach']);
  });

  it('lists the MorseLife concerts as two, a day apart, with their own photos; nothing is a double concert', () => {
    expect(events.filter((e) => /double/i.test(e.title))).toEqual([]);
    const two = events.filter((e) => e.venueId === 'morselife-home');
    expect(two.map((e) => [e.date, e.title])).toEqual([['2025-11-26', 'MorseLife Thanksgiving Concert'], ['2025-11-25', 'MorseLife Thanksgiving Concert']]);
    const numbers = (id: string) => (photos as Record<string, { file: string }[]>)[id].map((p) => Number(/(\d+)\.jpg$/.exec(p.file)![1]));
    expect(two.map((e) => numbers(e.id))).toEqual([[4, 6, 11, 12], [1, 2, 3, 5, 7, 8, 9, 10, 13, 14, 15]]);
  });

  it('files Sunscape’s assisted living concerts under senior living, its memory care ones under memory care', () => {
    const sunscape = events.filter((e) => e.venueId === 'sunscape-boca-raton');
    for (const e of sunscape) expect(kindOf(e, venues.find((v) => v.id === e.venueId)!), e.id).toBe(/Assisted Living/.test(e.title) ? 'senior-living' : 'memory-care');
    expect(sunscape.filter((e) => e.kind).length).toBeGreaterThan(0);
  });
});

describe('money', () => {
  it('sums 2026 raised to 13500 from Notes for Tomorrow and Sound of Giving', () => {
    const raised2026 = events.filter((e) => e.date.startsWith('2026') && e.raised);
    expect(raised2026.reduce((n, e) => n + (e.raised ?? 0), 0)).toBe(13500);
    expect(raised2026.map((e) => e.raised).sort()).toEqual([5000, 8500]);
  });
});

describe('people and stats', () => {
  it('lists the eleven team members in order', () => {
    expect(people.map((p) => p.name)).toEqual([
      'Leonardo Carvalho',
      'Ziqi Qin',
      'Adriano Carvalho',
      'Christina Koyama',
      'Willis Hongyuan Liu',
      'Abhay Agarwal',
      'Andrew Chen',
      'Zibo Nie',
      'Jayden Cheng',
      'Zachary Qian-Liu',
      'Aaron duFrend',
    ]);
  });

  it('puts Abhay on the leadership team and Jayden on the Junior Team', () => {
    const find = (id: string) => people.find((p) => p.id === id)!;
    expect([find('abhay-agarwal').group, find('abhay-agarwal').role]).toEqual(['leadership', 'General Manager']);
    expect([find('jayden-cheng').group, find('jayden-cheng').role]).toEqual(['junior', 'Art Director']);
  });

  it('puts Willis, then Zachary, at the head of OCAPEX@Health, Willis keeping his place among the leaders', () => {
    const find = (id: string) => people.find((p) => p.id === id)!;
    expect(find('zachary-qian-liu').group).toBe('health');
    expect(find('willis-hongyuan-liu').group).toBe('leadership');
    expect(teamSeats.filter((s) => s.group === 'health').map((s) => [s.person, s.role])).toEqual([
      ['willis-hongyuan-liu', 'Program Founder and Director'],
      ['zachary-qian-liu', 'Program Co-Director'],
    ]);
  });

  it('marks the three concerts OCAPEX@Health spoke at, each with its photos', () => {
    const talks = events.filter((e) => e.health);
    expect(talks.map((e) => e.date)).toEqual(['2026-12-23', '2026-12-22', '2026-11-28']);
    for (const e of talks) expect((photos as Record<string, unknown[]>)[e.id].length, e.id).toBeGreaterThan(20);
  });

  it("keeps Abhay's full profile: the card bio plus the expanded story", () => {
    const abhay = people.find((p) => p.id === 'abhay-agarwal')!;
    const full = [abhay.bio, ...(abhay.story ?? [])].join(' ');
    expect(abhay.bio.startsWith('Abhay Agarwal, a freshman at North Broward Preparatory School')).toBe(true);
    expect(full).toContain('Abhay founded Kind Kingdom in 2025');
    expect(full).toContain('teaches essential values such as respect, kindness, cleanliness, positivity, and cooperation');
    expect(full).toContain('He especially enjoys performing the violin for senior citizens');
    expect(full.endsWith('Abhay enjoys playing tennis and reading books.')).toBe(true);
  });

  it("keeps Leo's full story verbatim in people.ts", () => {
    const story = people[0].story ?? [];
    expect(story.length).toBeGreaterThan(5);
    expect(story[0].startsWith('I started playing the violin when I was six years old')).toBe(true);
    expect(story.some((p) => p.includes('In 2022, when I was thirteen, my viola teacher brought me along to perform at a senior living center'))).toBe(true);
    expect(story[story.length - 1]).toContain('It is the opportunities we can create for others.');
  });

  it('lists the eight stat ids in order', () => {
    expect(stats.map((s) => s.id)).toEqual([
      'performances',
      'reached',
      'partners25',
      'participations',
      'musicians',
      'hours',
      'pieces',
      'raised2026',
    ]);
  });
});

describe('stats against the real data (spec 11, I5)', () => {
  it('no declared stat is below the count the data itself proves', () => {
    const errors = statErrors(resolveStats(stats, events, partners, siteToday()));
    expect(errors, errors.join('\n')).toEqual([]);
  });
});

describe('placeholder venues (I6)', () => {
  it('flags exactly the venues whose name or city is still a placeholder', () => {
    const flagged = venues.filter((v) => v.placeholder).map((v) => v.id).sort();
    expect(flagged).toEqual(['imagina-15th-anniversary-boca-raton']);
  });

  it('every venue with a regional city or a generic name is flagged', () => {
    for (const v of venues) {
      if (v.city === 'South Florida' || /\bvenue\b/i.test(v.name)) expect(v.placeholder, v.id).toBe(true);
    }
  });
});
