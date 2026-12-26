import { describe, it, expect } from 'vitest';
import { chapters } from '../../src/data/chapters';
import { events } from '../../src/data/events';
import * as record from '../fixtures/record';
import { venues } from '../../src/data/venues';
import { milestones } from '../../src/data/milestones';
import { decisions } from '../../src/data/decisions';
import { chapterLabel, chapterLine, chapterLines, chapterLinesText, chapterOf, chapterCounts, chapterSince, chapterSmsHref, chapterWhere, firstPerformance, totals } from '../../src/lib/chapters';
import { eventPhotos } from '../../src/lib/photos';
import { regionMaps } from '../../src/lib/map';
import { launchIssues } from '../../src/lib/readiness';
import { visit, join } from '../../src/data/visit';
import type { OcEvent, Venue } from '../../src/data/types';

const today = '2026-11-28';
const RC_ID = 'ev-rivercourt-residences-concert-november-1-2026';

describe('chapters data', () => {
  it('lists South Florida and Groton', () => {
    expect(chapters.map((c) => [c.id, c.name, c.state, c.since])).toEqual([
      ['south-florida', 'South Florida', 'FL', '2022'],
      ['groton', 'Groton, Massachusetts', 'MA', '2026'],
    ]);
  });

  it('names the Groton chapter Notes of Giving, always with its town', () => {
    expect(chapters.map(chapterLabel)).toEqual(['South Florida', 'Notes of Giving (Groton, MA)']);
  });

  it('gives every venue a state', () => {
    expect(venues.every((v) => v.state === 'FL' || v.state === 'MA')).toBe(true);
  });

  it('has the RiverCourt Residences concert and venue', () => {
    const rc = events.find((e) => e.id === RC_ID)!;
    expect([rc.title, rc.date, rc.type, rc.status, chapterOf(rc, venues)]).toEqual([
      'RiverCourt Residences Concert', '2026-11-01', 'community', 'confirmed', 'groton',
    ]);
    expect(rc.id).toBe(RC_ID);
    const v = venues.find((x) => x.id === 'rivercourt-residences')!;
    expect(v).toMatchObject({ name: 'RiverCourt Residences', city: 'Groton', state: 'MA', venueType: 'senior-living' });
    expect(v.address).toBe('8 W Main St, West Groton, MA');
    expect([v.lat, v.lng]).toEqual([42.602848688147, -71.626992855841]);
  });

  it('has eight described photos for the concert and a milestone that links to it', () => {
    const ph = eventPhotos(RC_ID);
    expect(ph).toHaveLength(8);
    expect(ph[3].alt).toBe('A student plays the drum kit.');
    expect(ph[7].alt).toBe('Two student violinists play side by side.');
    expect(milestones.find((m) => m.eventId === RC_ID)).toMatchObject({
      date: '2026-11-01', title: 'A second chapter, Notes of Giving, opens in Groton, Massachusetts',
    });
  });

  it('records the open donation and contact decisions', () => {
    expect(decisions.donation).toMatchObject({ processorUrl: null, amounts: null });
    expect(decisions.chapterContacts).toBeNull();
  });
});

describe('chapter counts', () => {
  const ev = (o: Partial<OcEvent>): OcEvent => ({ id: 'e', title: 't', date: '2025-01-01', venueId: 'a', type: 'community', status: 'confirmed', ...o });
  const vn = (id: string, state: Venue['state']): Venue => ({ id, name: id, city: 'x', state, venueType: 'senior-living' });

  it('derives the chapter from the venue state unless the event names one', () => {
    const vs = [vn('a', 'FL'), vn('b', 'MA')];
    expect(chapterOf(ev({}), vs)).toBe('south-florida');
    expect(chapterOf(ev({ venueId: 'b' }), vs)).toBe('groton');
    expect(chapterOf(ev({ chapter: 'groton' }), vs)).toBe('groton');
  });

  it('counts the record per chapter and in total', () => {
    const { events, venues } = record;
    expect(totals(events, venues, today)).toEqual({ performances: 50, places: 30, states: 2 });
    expect(chapterCounts(events, venues, today).groton).toEqual({ performances: 1, places: 1 });
    expect(chapterCounts(events, venues, today)['south-florida']).toEqual({ performances: 49, places: 29 });
  });

  it('leaves mentorship, tentative and future events out', () => {
    const vs = [vn('a', 'FL')];
    const evs = [ev({ id: '1' }), ev({ id: '2', type: 'mentorship' }), ev({ id: '3', status: 'tentative' }), ev({ id: '4', date: '2027-01-01' })];
    expect(totals(evs, vs, today)).toEqual({ performances: 1, places: 1, states: 1 });
  });
});

describe('regionMaps', () => {
  it('draws South Florida and Massachusetts', () => {
    const { events, venues } = record;
    const [fl, ma] = regionMaps(events, venues, today);
    expect([fl.id, fl.name, ma.id, ma.name]).toEqual(['south-florida', 'South Florida', 'massachusetts', 'Massachusetts']);
    expect(ma.pins.map((p) => p.venue.id)).toEqual(['rivercourt-residences']);
    expect(ma.pins[0].x).toBeGreaterThan(0);
    expect(ma.pins[0].x).toBeLessThan(ma.width);
    expect(ma.pins[0].y).toBeGreaterThan(0);
    expect(ma.pins[0].y).toBeLessThan(ma.height);
    expect(ma.paths.length).toBeGreaterThan(0);
    expect(fl.pins).toHaveLength(28);
    expect(fl.unmapped).toHaveLength(1);
  });
});

describe('launch issues for the new decisions', () => {
  it('lists donation, once giving is open, and chapter contact as open', () => {
    const asked = (open: boolean) =>
      launchIssues({ events, venues, decisions: { ...decisions, donation: { open, processorUrl: null, amounts: null } }, visit, join, today });
    expect(asked(false).filter((i) => /donation/i.test(i))).toEqual([]);
    const issues = asked(true);
    expect(issues).toEqual(expect.arrayContaining([
      'Donation: no payment processor (decisions.donation.processorUrl).',
      'Donation: amounts not confirmed (decisions.donation.amounts).',
      'Chapters: Massachusetts contact for visits and joining not confirmed (decisions.chapterContacts).',
    ]));
    expect(issues.some((i) => i.startsWith('decisions.chapterContacts'))).toBe(false);
  });

  it('is quiet once they are filled', () => {
    const filled = { donation: { open: true, processorUrl: 'https://pay.example', amounts: [25] }, chapterContacts: { groton: 'a@b.c' } };
    const issues = launchIssues({ events: [], venues: [], decisions: filled, visit: {}, join: {}, today });
    expect(issues).toEqual([]);
  });
});

describe('chapterWhere and chapterSince', () => {
  it('says where someone is, as a sentence reads it', () => {
    expect(chapterWhere('south-florida')).toBe('in South Florida');
    expect(chapterWhere('groton')).toBe('around Groton, Massachusetts');
  });

  it('names the founding chapter and the second, with the year each opened', () => {
    expect(chapterSince('south-florida')).toBe('The founding chapter, since 2022.');
    expect(chapterSince('groton')).toBe('Notes of Giving, our second chapter, since 2026.');
  });
});

describe('firstPerformance', () => {
  it('is RiverCourt Residences for Groton and the first concert on record for South Florida', () => {
    const groton = firstPerformance('groton', events, venues, today)!;
    expect(groton.event.id).toBe(RC_ID);
    expect(groton.venue.name).toBe('RiverCourt Residences');
    expect(firstPerformance('south-florida', events, venues, today)!.event.date).toBe('2022-11-25');
  });

  it('is undefined for a chapter that has not played yet', () => {
    expect(firstPerformance('groton', events, venues, '2026-11-01')).toBeUndefined();
  });
});

describe('chapter text lines (decisions.chapterContacts)', () => {
  const MAIN = { tel: '+17867866003', display: '(786) 786-6003' };
  const OWN = { groton: '(978) 555-0123' };

  it('uses the main line for every chapter while the decision is null or names no chapter', () => {
    for (const contacts of [null, {}]) {
      expect(chapterLine('south-florida', contacts)).toEqual(MAIN);
      expect(chapterLine('groton', contacts)).toEqual(MAIN);
      expect(chapterLinesText(contacts)).toBe('(786) 786-6003');
    }
  });

  it("gives a chapter its own number when one is set, and the others keep the main line", () => {
    expect(chapterLine('groton', OWN)).toEqual({ tel: '+19785550123', display: '(978) 555-0123' });
    expect(chapterLine('south-florida', OWN)).toEqual(MAIN);
    expect(chapterLine('groton', { groton: '+1 978 555 0123' })).toEqual({ tel: '+19785550123', display: '(978) 555-0123' });
    expect(chapterLinesText(OWN)).toBe('(786) 786-6003 in South Florida, or (978) 555-0123 around Groton, Massachusetts');
  });

  it('lists the lines to link: one while the chapters share it, else one per chapter with where it is for', () => {
    expect(chapterLines(null)).toEqual([MAIN]);
    expect(chapterLines({})).toEqual([MAIN]);
    expect(chapterLines({ 'south-florida': '(786) 786-6003', groton: '786.786.6003' })).toEqual([MAIN]);
    expect(chapterLines(OWN)).toEqual([
      { ...MAIN, where: 'in South Florida' },
      { tel: '+19785550123', display: '(978) 555-0123', where: 'around Groton, Massachusetts' },
    ]);
  });

  it('builds the sms link the way the main line is built', () => {
    expect(chapterSmsHref('groton', 'Hi OCAPEX', null)).toBe('sms:+17867866003?&body=Hi%20OCAPEX');
    expect(chapterSmsHref('groton', 'Hi OCAPEX', {})).toBe('sms:+17867866003?&body=Hi%20OCAPEX');
    expect(chapterSmsHref('groton', 'Hi OCAPEX', OWN)).toBe('sms:+19785550123?&body=Hi%20OCAPEX');
    expect(chapterSmsHref('south-florida', 'Hi OCAPEX', OWN)).toBe('sms:+17867866003?&body=Hi%20OCAPEX');
  });

  it('fails the build, naming decisions.ts, for a value that is not a phone number', () => {
    for (const bad of ['', 'ask Leo', 'groton@example.com', '555-0123', '(078) 555-0123', '(978) 555-0123 ext 4']) {
      expect(() => chapterLine('groton', { groton: bad }), bad).toThrow(/src\/data\/decisions\.ts/);
    }
  });
});
