import { describe, expect, it } from 'vitest';
import { events, venues } from '../fixtures/record';
import { regionMaps } from '../../src/lib/map';
import type { OcEvent, Venue } from '../../src/data/types';
import { venuePlace } from '../../src/lib/archive';
import { MARK_SAMPLE, dotLabel as dotLine, dotMark, dotNote, essayDots, layoutKind, layoutMap, layoutYear, mapGeometry, placeGroups, placeLine, placeSays, yearCountText, type Placed } from '../../src/lib/essay';
import { essayNotes as notesOf } from '../../src/lib/essay-notes';

// Dates hold together with no-break spaces; read them here as plain ones.
const plain = (s: string) => s.replace(/\u00a0/g, ' ');
const dotLabel = (d: Parameters<typeof dotLine>[0]) => plain(dotLine(d));
const essayNotes = (...a: Parameters<typeof notesOf>) => JSON.parse(plain(JSON.stringify(notesOf(...a)))) as ReturnType<typeof notesOf>;

const today = '2026-11-28';
const regions = regionMaps(events, venues, today);
const dots = essayDots(events, venues, regions, today);
const geo = mapGeometry(regions);
const RC = 'ev-rivercourt-residences-concert-november-1-2026';
const dotsAfterDec8 = essayDots(events, venues, regionMaps(events, venues, '2026-12-10'), '2026-12-10');

// Stage sizes: a wide desktop chart column, a laptop, a tablet and a phone (the chart under 800px).
const BOXES = [
  { w: 860, h: 700 },
  { w: 720, h: 560 },
  { w: 640, h: 760 },
  { w: 358, h: 520 },
];

function inside(p: Placed, box: { w: number; h: number }) {
  return p.x - p.r >= -0.01 && p.y - p.r >= -0.01 && p.x + p.r <= box.w + 0.01 && p.y + p.r <= box.h + 0.01;
}

describe('essayDots', () => {
  it('is one dot per performance and per upcoming or tentative event, mentorship excluded, oldest first', () => {
    const expected = events.filter((e) => e.type !== 'mentorship');
    expect(dots.length).toBe(expected.length);
    expect(dots.map((d) => d.id).sort()).toEqual(expected.map((e) => e.id).sort());
    for (let i = 1; i < dots.length; i++) expect(dots[i].date >= dots[i - 1].date).toBe(true);
    dots.forEach((d, i) => expect(d.i).toBe(i));
  });

  it('marks what is played, what is still to be confirmed and what is next', () => {
    expect(dots.filter((d) => d.status === 'played').length).toBe(50);
    expect(dots.filter((d) => d.status === 'maybe').length).toBe(0);
    expect(dots.filter((d) => d.status === 'next').map((d) => d.date)).toEqual(['2026-12-08']);
    // December 8 passed and still marked tentative: still to be confirmed.
    expect(dotsAfterDec8.filter((d) => d.status === 'maybe').map((d) => d.date)).toEqual(['2026-12-08']);
  });

  it('puts RiverCourt in Massachusetts, on its own pin, on the second-state step', () => {
    const rc = dots.find((d) => d.id === RC)!;
    expect(rc.region).toBe('ma');
    expect(rc.pin).not.toBeNull();
    expect(rc.k).toBe(5);
    expect(dots.filter((d) => d.region === 'ma').length).toBe(1);
  });

  it('brings the first year in on step 1, the quiet years on 2, the year before last on 3, the last on 4', () => {
    const k = (year: number) => [...new Set(dots.filter((d) => d.year === year && d.region === 'fl').map((d) => d.k))];
    expect(k(2022)).toEqual([1]);
    expect(k(2023)).toEqual([2]);
    expect(k(2024)).toEqual([2]);
    expect(k(2025)).toEqual([3]);
    expect(k(2026)).toEqual([4]);
  });

  it('leaves the places with no mapped location off the map', () => {
    const off = dots.filter((d) => !d.pin).map((d) => d.venue);
    expect(new Set(off)).toEqual(new Set(['MorseLife Home']));
  });
});

describe('what a dot says (one definition for the chart, the partner rows and the Archive)', () => {
  const byId = (id: string) => dots.find((d) => d.id === id)!;
  const next = dots.find((d) => d.status === 'next')!;
  const maybe = dotsAfterDec8.find((d) => d.status === 'maybe')!;
  const stage = dots.find((d) => d.status === 'played' && !d.care)!;

  it('gives each dot its mark: care community, public stage, still to be confirmed, or next', () => {
    expect(dotMark(byId(RC))).toBe('is-care');
    expect(dotMark(stage)).toBe('is-stage');
    expect(dotMark(maybe)).toBe('is-maybe');
    expect(dotMark(next)).toBe('is-next');
    expect(MARK_SAMPLE).toEqual({ 'is-care': 'dot', 'is-stage': 'dot dot--stage', 'is-maybe': 'dot dot--hollow', 'is-next': 'dot dot--ring' });
  });

  it('notes the kind of place, then the status when it is not played yet', () => {
    expect(dotNote(byId(RC))).toBe('Senior living');
    expect(dotNote(next)).toBe('Disability care, planned');
    expect(dotNote(maybe)).toMatch(/, still to be confirmed$/);
  });

  it('labels a dot with its date, title, place and note', () => {
    expect(dotLabel(byId(RC))).toBe('November 1, 2026: RiverCourt Residences Concert. RiverCourt Residences, Groton, Massachusetts. Senior living.');
    expect(dotLabel(next)).toBe('December 8, 2026: Ann Storck Center Partnership Christmas Concert. Ann Storck Center, Fort Lauderdale. Disability care, planned.');
  });

  it('counts a year’s column in the legend’s words: dashed is still to be confirmed, the ring is next', () => {
    expect(yearCountText({ played: 18, maybe: 0, next: 0 }, false)).toBe('18 concerts');
    expect(yearCountText({ played: 1, maybe: 0, next: 0 }, false)).toBe('1 concert');
    expect(yearCountText({ played: 25, maybe: 3, next: 1 }, false)).toBe('25 played, 3 to be confirmed, 1 next');
    expect(yearCountText({ played: 25, maybe: 4, next: 0 }, false)).toBe('25 played, 4 to be confirmed');
    expect(yearCountText({ played: 0, maybe: 0, next: 1 }, false)).toBe('1 next');
    expect(yearCountText({ played: 25, maybe: 3, next: 1 }, false)).not.toMatch(/hollow/);
    // A phone has room for the sum only.
    expect(yearCountText({ played: 25, maybe: 3, next: 1 }, true)).toBe('25 + 4');
    expect(yearCountText({ played: 18, maybe: 0, next: 0 }, true)).toBe('18');
    expect(yearCountText({ played: 0, maybe: 0, next: 1 }, true)).toBe('+1');
  });

  it('never repeats a city the venue name already ends with, as venuePlace does', () => {
    const sunscape = dots.find((d) => d.venue === 'Sunscape Boca Raton')!;
    expect(placeLine(sunscape)).toBe('Sunscape Boca Raton');
    expect(placeLine({ venue: 'HarborChase of Boynton Beach', city: 'Boynton Beach', state: 'FL' })).toBe('HarborChase of Boynton Beach');
    expect(placeLine(byId(RC))).toBe('RiverCourt Residences, Groton, Massachusetts');
    expect(placeLine({ venue: 'Groton Town Hall Groton', city: 'Groton', state: 'MA' })).toBe('Groton Town Hall Groton, Massachusetts');
    for (const d of dots) {
      const v = venues.find((x) => x.id === d.venueId)!;
      expect(placeLine(d), d.id).toBe(`${venuePlace(v)}${v.state === 'FL' ? '' : ', Massachusetts'}`);
      if (v.name.endsWith(v.city)) expect(dotLabel(d), d.id).not.toContain(`${v.name}, ${v.city}`);
    }
  });
});

describe.each(BOXES)('layouts in a $w x $h stage', (box) => {
  it('year view: every dot inside the stage, one column per year from 2022 to 2026', () => {
    const y = layoutYear(dots, box);
    expect(y.dots.length).toBe(dots.length);
    for (const p of y.dots) expect(inside(p, box)).toBe(true);
    expect(y.columns.map((c) => c.year)).toEqual([2022, 2023, 2024, 2025, 2026]);
    dots.forEach((d, i) => {
      const col = y.columns.find((c) => c.year === d.year)!;
      expect(y.dots[i].x).toBeGreaterThanOrEqual(col.x0);
      expect(y.dots[i].x).toBeLessThanOrEqual(col.x1);
    });
    // Columns never overlap one another.
    for (let c = 1; c < y.columns.length; c++) expect(y.columns[c].x0).toBeGreaterThan(y.columns[c - 1].x1);
  });

  it('year view: the line to the Groton note starts at a Groton dot and crosses no other', () => {
    // Two more concerts around Groton's, as in December 2026, put dots after it in its row.
    const around = [...events, ...['2026-12-10', '2026-12-11', '2026-12-12'].map((date, i): OcEvent => ({ id: `ev-around-${i}`, title: 'A concert', date, venueId: i === 1 ? 'rivercourt-residences' : 'ann-storck-center', type: 'community', status: 'confirmed' }))];
    for (const list of [dots, essayDots(around, venues, regionMaps(around, venues, '2026-12-20'), '2026-12-20')]) {
      const y = layoutYear(list, box);
      const inRow = list.filter((d) => d.year === 2026 && Math.abs(y.dots[d.i].y - y.note!.y) < 1);
      const last = inRow.reduce((a, b) => (y.dots[b.i].x > y.dots[a.i].x ? b : a));
      expect(last.region).toBe('ma');
      expect(y.note!.fromX).toBeGreaterThan(y.dots[last.i].x);
    }
  });

  it('kind view: every dot inside the stage, one row per kind of place in use', () => {
    const k = layoutKind(dots, box, layoutYear(dots, box).pitch);
    for (const p of k.dots) expect(inside(p, box)).toBe(true);
    expect(new Set(k.rows.map((r) => r.kind))).toEqual(new Set(dots.map((d) => d.kind)));
    expect(k.rows.length).toBe(new Set(dots.map((d) => d.kind)).size);
    dots.forEach((d, i) => {
      const row = k.rows.find((r) => r.kind === d.kind)!;
      expect(k.dots[i].y).toBeGreaterThanOrEqual(row.y0);
      expect(k.dots[i].y).toBeLessThanOrEqual(row.y1);
    });
    // "Rehab and nursing" is 141px wide at its largest and ends 12px before the dots: it must not be cut off.
    if (!k.narrow) expect(k.labelX).toBeGreaterThanOrEqual(141 + 12);
    // Care communities first, then public stages.
    const care = k.rows.map((r) => r.care);
    expect(care).toEqual([...care].sort((a, b) => Number(b) - Number(a)));
  });

  it('map view: every dot inside the stage, RiverCourt in the Massachusetts panel, no place hiding another', () => {
    const m = layoutMap(dots, box, geo);
    for (const p of m.dots) expect(inside(p, box)).toBe(true);
    const rc = m.dots[dots.findIndex((d) => d.id === RC)];
    expect(rc.x).toBeGreaterThanOrEqual(m.ma.x);
    expect(rc.x).toBeLessThanOrEqual(m.ma.x + m.ma.w);
    expect(rc.y).toBeGreaterThanOrEqual(m.ma.y);
    expect(rc.y).toBeLessThanOrEqual(m.ma.y + m.ma.h);
    // The three panels sit side by side or stacked, never on top of each other.
    const apart = (a: typeof m.main, b: typeof m.main) => a.x + a.w <= b.x + 0.5 || b.x + b.w <= a.x + 0.5 || a.y + a.h <= b.y + 0.5 || b.y + b.h <= a.y + 0.5;
    expect(apart(m.main, m.inset)).toBe(true);
    expect(apart(m.main, m.ma)).toBe(true);
    expect(apart(m.inset, m.ma)).toBe(true);
    const leads = placeGroups(dots).map((g) => g.lead);
    for (const a of leads)
      for (const b of leads) {
        if (b <= a) continue;
        const A = m.dots[a], B = m.dots[b];
        const overlap = A.r + B.r - Math.hypot(A.x - B.x, A.y - B.y);
        expect(overlap, `${dots[a].title} / ${dots[b].title}`).toBeLessThanOrEqual(0.25 * Math.min(A.r, B.r));
      }
  });

  it('map view: the dots of a place stand on one spot, its area in proportion to its visits', () => {
    const m = layoutMap(dots, box, geo);
    for (const { lead, all, visits } of placeGroups(dots)) {
      for (const i of all) expect(m.dots[i]).toEqual(m.dots[lead]);
      expect((m.dots[lead].r / (m.dot / 2)) ** 2, dots[lead].venue).toBeCloseTo(Math.max(1, visits));
    }
  });

  it('map view: a dot pinned in Delray Beach or Boca Raton lands in the enlarged panel', () => {
    const m = layoutMap(dots, box, geo);
    const i = dots.findIndex((d) => d.venue === 'Sunscape Boca Raton');
    const p = m.dots[i];
    const slack = p.r * 3;
    expect(p.x).toBeGreaterThanOrEqual(m.inset.x - slack);
    expect(p.x).toBeLessThanOrEqual(m.inset.x + m.inset.w + slack);
    expect(p.y).toBeGreaterThanOrEqual(m.inset.y - slack);
    expect(p.y).toBeLessThanOrEqual(m.inset.y + m.inset.h + slack);
  });
});

describe('a place as one dot (the map view)', () => {
  const at = (venue: string) => dots.filter((d) => d.venue === venue);

  it('groups the dots by place, led by the last concert played there', () => {
    const groups = placeGroups(dots);
    expect(groups.length).toBe(new Set(dots.map((d) => d.venue)).size);
    expect(groups.flatMap((g) => g.all).sort((a, b) => a - b)).toEqual(dots.map((d) => d.i));
    for (const g of groups) {
      const played = g.all.filter((i) => dots[i].status === 'played');
      expect(g.visits).toBe(played.length);
      expect(g.lead).toBe(played.at(-1) ?? g.all[0]);
    }
  });

  it('says the visits, the place, its city and its kinds', () => {
    const sunscape = at('Sunscape Boca Raton').map((d, i) => ({ ...d, kind: i < 2 ? 'senior-living' as const : 'memory-care' as const }));
    const n = sunscape.length;
    expect(placeSays(sunscape)).toEqual({
      when: `${n} visits`, title: 'Sunscape Boca Raton', place: 'Boca Raton, Florida', note: 'memory care and senior living',
      label: `Sunscape Boca Raton, Boca Raton, Florida. Memory care and senior living. ${n} visits.`,
    });
    const [one] = at('RiverCourt Residences');
    expect(placeSays([one]).when).toBe('1 visit');
    expect(placeSays([one, { ...one, status: 'next' }]).when).toBe('1 visit, 1 not yet played');
    expect(placeSays([{ ...one, status: 'next' }]).when).toBe('1 not yet played');
  });
});

describe('essayNotes: what the chart says beside each view', () => {
  const at = (day: string, evs = events, vs = venues) => essayNotes(evs, vs, regionMaps(evs, vs, day), day);
  const say = (xs: string[]) => xs.join(' ');

  it('tells the years in two sentences, counted from the data', () => {
    const n = (y: string) => dots.filter((d) => d.status === 'played' && d.date.startsWith(y)).length;
    const [story] = at(today).year;
    expect(story).toBe(
      `We began at Grand Villa of Boynton Beach on November 25, 2022. Since then, we've participated in increasingly more events, with ${n('2025')} in 2025 and ${n('2026')} in 2026, including the beginning of the Massachusetts branch.`,
    );
  });

  it('says only that, whatever is on the calendar or still to be confirmed: the legend explains those marks', () => {
    for (const day of [today, '2026-12-10', '2027-01-12']) expect(at(day).year).toHaveLength(1);
    expect(say(at(today).year)).not.toMatch(/ring|dashed/);
  });

  it('names the most common kind of place and the place we keep going back to', () => {
    expect(say(at(today).kind)).toMatch(/^About half of our concerts are in senior living communities\. Memory care comes next/);
  });

  it('counts the places and accounts for every dot in the side tray of the map', () => {
    const map = say(at(today).map);
    expect(map).toContain('We have played in 30 places in two states, from Palm Beach Gardens down to Coconut Grove, and in Groton, Massachusetts.');
    expect(map).toContain('On the map, each dot is a location, its size dependent on the amount of visits.');
    const tray = dots.filter((d) => !d.pin);
    expect(tray.length).toBe(1);
    for (const d of tray) expect(map).toContain(`${d.venue} has no mapped location, so its dot waits at the side.`);
    const room: Venue = { id: 'test-room', name: 'Test Room', city: 'Weston', state: 'FL', venueType: 'community' };
    const planned: OcEvent = { id: 'ev-test-room', title: 'A concert at Test Room', date: '2026-12-20', venueId: room.id, type: 'community', status: 'tentative' };
    expect(say(at(today, [...events, planned], [...venues, room]).map)).toContain('MorseLife Home and Test Room have no mapped location');
  });

  it('is short: no view says more than fifty words', () => {
    for (const [view, paras] of Object.entries(at(today))) expect(say(paras).split(/\s+/).length, view).toBeLessThanOrEqual(50);
  });

  it('is empty, not broken, before anything has been played', () => {
    expect(at('2020-01-01', [])).toEqual({ year: [], kind: [], map: [] });
  });
});

// Adding a concert is one data edit (2026-11-08 spec), whatever its year: the words are counted.
describe('a concert in a new year', () => {
  const jan: OcEvent = { id: 'ev-test-january-2027', title: 'A January 2027 concert', date: '2027-01-15', venueId: 'ann-storck-center', type: 'partnership', status: 'tentative' };
  const more = [...events, jan];
  const later = '2026-12-10'; // after December 8, so January is the only one on the calendar
  const dotsLater = essayDots(more, venues, regionMaps(more, venues, later), later);

  it('once played: the last two years are the new one and the one before', () => {
    const played = more.map((e) => (e.id === jan.id ? { ...e, status: 'confirmed' as const } : e));
    const feb = '2027-02-01';
    expect(essayNotes(played, venues, regionMaps(played, venues, feb), feb).year[0]).toMatch(/, with \d+ in 2026 and 1 in 2027, including the beginning of the Massachusetts branch\.$/);
  });

  it.each(BOXES)('gains a 2027 column in the year view: every dot inside a $w x $h stage, the columns apart', (box) => {
    const y = layoutYear(dotsLater, box);
    expect(y.columns.map((c) => c.year)).toEqual([2022, 2023, 2024, 2025, 2026, 2027]);
    for (const p of y.dots) expect(inside(p, box)).toBe(true);
    for (let c = 1; c < y.columns.length; c++) expect(y.columns[c].x0).toBeGreaterThan(y.columns[c - 1].x1);
    // The full year keeps its width: a one-dot column after it does not make it a tall, thin one.
    const width = (ys: typeof y, year: number) => { const c = ys.columns.find((x) => x.year === year)!; return Math.round((c.x1 - c.x0) / ys.pitch); };
    expect(width(y, 2026)).toBe(width(layoutYear(dots, box), 2026));
    expect(y.note).not.toBeNull();
  });
});
