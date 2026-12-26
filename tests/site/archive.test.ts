import { describe, expect, it } from 'vitest';
import { events } from '../../src/data/events';
import { venues } from '../../src/data/venues';
import { groupByYear, nextConcert, performances, upcoming, venueAddress } from '../../src/lib/archive';
import { chapterOf } from '../../src/lib/chapters';
import { formatDate as dateLine, siteToday } from '../../src/lib/dates';
import { KIND_LABEL, kindOf } from '../../src/lib/essay';
import { matches, type ArchiveFilters } from '../../src/lib/filters';
import { eventPhotos } from '../../src/lib/photos';
import { loadPage, saidText } from './helpers';

const doc = loadPage('archive.html');
const today = siteToday();
const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
/** The site's dates hold together with no-break spaces, which text() reads as plain ones. */
const formatDate = (iso: string) => dateLine(iso).replace(/\s/g, ' ');
const venueOf = (id: string) => venues.find((v) => v.id === id)!;
const RC = 'ev-rivercourt-residences-concert-november-1-2026';
const rows = [...doc.querySelectorAll<HTMLElement>('#archive-groups .entry')];
const row = (id: string) => doc.getElementById(id);
const summary = (id: string) => row(id)?.querySelector('summary, .entry__row');

describe('archive page', () => {
  it('H1 is The Archive', () => {
    expect(text(doc.querySelector('h1'))).toBe('The Archive');
  });
  it('intro states the start date and the performances count', () => {
    const intro = text(doc.querySelector('[data-archive-intro]'));
    expect(intro).toContain('Every performance since November 25, 2022');
    expect(intro).toContain(String(performances(events, today).length));
  });
  it('header marks Archive current', () => {
    expect(doc.querySelector('header.site-header a[aria-current="page"]')?.getAttribute('href')).toBe('/archive.html');
  });
  it('has the lightbox outside main, no inline style attributes', () => {
    expect(doc.querySelector('main #lightbox')).toBeNull();
    expect(doc.getElementById('lightbox')).not.toBeNull();
    expect(doc.querySelectorAll('[style]').length).toBe(0);
  });
});

describe('archive: the chart in free mode (spec section 9)', () => {
  const chart = doc.querySelector<HTMLElement>('[data-essay]');
  const perf = events.filter((e) => e.type !== 'mentorship');

  it('is the essay chart with its controls in the reader’s hands, no essay steps', () => {
    expect(chart?.querySelectorAll('.step').length).toBe(0);
    expect(chart?.querySelectorAll('.essay__note').length).toBe(3);
    expect([...(chart?.querySelectorAll('.seg button') ?? [])].map(text)).toEqual(['Year', 'Type', 'Map']);
    expect(chart?.querySelector('select[data-place]')).not.toBeNull();
    expect(text(chart?.querySelector('button[data-replay]'))).toBe('Replay');
  });

  it('is server-rendered with one dot per performance, each labelled', () => {
    const dots = [...(chart?.querySelectorAll('.g-dots .dot-btn') ?? [])];
    expect(dots.length).toBe(perf.length);
    for (const e of perf) expect(dots.some((d) => d.getAttribute('aria-label')?.includes(e.title)), e.id).toBe(true);
    const model = JSON.parse(chart?.querySelector('script[data-essay-model]')?.textContent ?? '{}');
    expect(model.dots.length).toBe(perf.length);
  });

  it('labels the map panels, the second one exactly Massachusetts', () => {
    expect(text(chart?.querySelector('[data-lab="main"]'))).toBe('South Florida');
    expect(text(chart?.querySelector('[data-lab="ma"]'))).toBe('Massachusetts');
  });

  it('hides the picture until the script lays it out, and points to the list without JavaScript', () => {
    expect(chart?.querySelector('.graphic')?.hasAttribute('hidden')).toBe(true);
    expect(text(chart?.querySelector('noscript'))).toBe('The chart needs JavaScript. Every performance is listed below.');
    // The Archive is the list: the chart's own copy of it would say everything twice.
    expect(chart?.querySelector('details.all')).toBeNull();
  });
});

describe('archive: next up, at the top of the list', () => {
  const next = doc.querySelector('[data-end="next"]');
  const coming = upcoming(events, today);

  it('is there only while something is coming up, before the filters and the list', () => {
    if (!coming.length) {
      expect(next).toBeNull();
      return;
    }
    const form = doc.querySelector('[data-archive-filters]')!;
    expect(next!.compareDocumentPosition(form) & 4).toBeTruthy();
    expect(next!.compareDocumentPosition(doc.querySelector('#archive-groups')!) & 4).toBeTruthy();
  });

  it('names the next concert with its date, place and status; every upcoming event is an entry here', () => {
    const concert = nextConcert(events, today);
    for (const e of coming) expect(e === concert ? next?.id : next?.querySelector(`.entry[id="${e.id}"]`)?.id, e.id).toBe(e.id);
    if (!concert) {
      expect(text(doc.querySelector('.listing'))).not.toContain('Next up');
      return;
    }
    expect(concert.type).not.toBe('mentorship');
    expect(text(next)).toContain('Next up');
    expect(text(next?.querySelector('.end__date'))).toBe(formatDate(concert.date));
    expect(text(next?.querySelector('.end__title'))).toBe(concert.title);
    expect(text(next)).toContain(venueAddress(venueOf(concert.venueId)));
    if (concert.status === 'tentative') expect(text(next)).toContain('planned');
  });

  it('does not set the most recent one apart: it is the first of the list (Leonardo, 2026-12-22)', () => {
    expect(text(doc.querySelector('.listing'))).not.toContain('Most recent');
    const newest = events.filter((e) => e.date < today).map((e) => e.date).sort().at(-1);
    expect(events.find((e) => e.id === rows[0].id)?.date).toBe(newest);
  });
});

describe('archive: every performance, grouped by year', () => {
  const past = events.filter((e) => e.date < today);

  it('has every event as an entry, the past ones in the list, the upcoming ones at the top', () => {
    for (const e of events) expect(doc.querySelectorAll(`.entry[id="${e.id}"]`).length, e.id).toBe(1);
    expect(rows.map((r) => r.id).sort()).toEqual(past.map((e) => e.id).sort());
  });

  it('years appear in descending order, newest entry first in each', () => {
    const years = [...doc.querySelectorAll('[data-year-group]')].map((s) => Number(s.getAttribute('data-year-group')));
    expect(years).toEqual(groupByYear(past).map((g) => g.year));
    for (const g of groupByYear(past)) {
      const ids = [...doc.querySelectorAll(`[data-year-group="${g.year}"] .entry`)].map((r) => r.id);
      expect(ids).toEqual(g.events.map((e) => e.id));
    }
  });

  it('shows the day of every performance on its row, and the year to a screen reader', () => {
    for (const e of events) {
      const [y, m, d] = e.date.split('-').map(Number);
      const month = new Date(Date.UTC(y, m - 1, d)).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
      const time = doc.querySelector(`.entry[id="${e.id}"] time`);
      if (time?.classList.contains('entry__date')) expect(text(time).replace(/\u00a0/g, ' '), e.id).toBe(`${month} ${d}, ${y}`);
      else expect(e.date >= today, e.id).toBe(true); // the next one, at the top, has its date in full
    }
  });

  it('shows the street address on every row, and the name of the place once (Leonardo, 2026-12-23)', () => {
    expect(text(summary(RC))).toContain('8 W Main St, West Groton, MA');
    for (const e of past) {
      const v = venueOf(e.venueId);
      const said = text(summary(e.id));
      const place = text(summary(e.id)?.querySelector('.entry__place'));
      if (v.venueType === 'online') {
        expect(place, e.id).toBe('Online.');
        continue;
      }
      expect(place, e.id).toMatch(/\d+ .+, (FL|MA)\./);
      expect(place, e.id).toContain(`${v.city}, ${v.state}`);
      if (!v.placeholder) expect(said.toLowerCase().split(v.name.toLowerCase()).length - 1, e.id).toBe(1);
    }
  });

  it('has the first Music Mentorship session at the church of the Sound of Giving concert', () => {
    for (const id of ['ev-music-mentorship-first-session-august-22-2026', 'ev-imagina-childrens-foundation-sound-of-giving-full-benefit-concert-august-8-2026'])
      expect(text(summary(id)?.querySelector('.entry__place')), id).toContain('Taft Street Baptist Church, 7241 Taft St, Pembroke Pines, FL.');
  });

  it('never repeats a city the venue name already ends with (M9), in the chart’s labels and tooltips too', () => {
    const repeats = venues.filter((v) => v.name.endsWith(v.city));
    expect(repeats.length).toBeGreaterThan(0);
    const said = saidText(doc);
    for (const v of repeats) expect(said.includes(`${v.name}, ${v.city}`), v.id).toBe(false);
  });

  it('marks each row as the chart does, with the kind of place written out', () => {
    for (const e of past) {
      const v = venueOf(e.venueId);
      const mark = row(e.id)?.querySelector('[data-mark]');
      if (e.type === 'mentorship') expect(mark?.classList.contains('square'), e.id).toBe(true);
      else {
        expect(mark?.classList.contains('dot'), e.id).toBe(true);
        expect(text(summary(e.id)), e.id).toContain(KIND_LABEL[kindOf(e, v)][0]);
      }
    }
  });

  it('entries carry their chapter, year, kind, partner and place for the filters (R7)', () => {
    for (const e of past) {
      const el = row(e.id)!;
      expect(el.getAttribute('data-chapter')).toBe(chapterOf(e, venues));
      expect(el.getAttribute('data-year')).toBe(e.date.slice(0, 4));
      expect(el.getAttribute('data-type')).toBe(kindOf(e, venueOf(e.venueId)));
      expect(el.getAttribute('data-partner')).toBe(e.partnerId ?? '');
      expect(el.getAttribute('data-venue')).toBe(e.venueId);
    }
  });

  it('the RiverCourt entry lists its 8 photos', () => {
    expect(eventPhotos(RC).length).toBe(8);
    expect(row(RC)?.tagName).toBe('DETAILS');
    expect(text(summary(RC))).toContain('8 photos');
    const thumbs = [...(row(RC)?.querySelectorAll('.photo-thumb') ?? [])];
    expect(thumbs.length).toBe(8);
    for (const t of thumbs) expect(t.getAttribute('data-group')).toBe(RC);
  });

  it('opens an entry only when there is something in it; an event with no photos shows no photos text', () => {
    for (const el of rows) {
      const e = events.find((x) => x.id === el.id)!;
      const hasBody = eventPhotos(e.id).length > 0 || !!e.note || !!e.raised || !!e.livestream || !!e.health;
      expect(el.tagName, e.id).toBe(hasBody ? 'DETAILS' : 'DIV');
    }
    for (const bare of past.filter((x) => eventPhotos(x.id).length === 0)) expect(text(row(bare.id)), bare.id).not.toMatch(/photos?\b/i);
  });

  it('past tentative events are listed as still to be confirmed and not counted, and only they are', () => {
    const t = past.filter((e) => e.status === 'tentative');
    expect(rows.filter((r) => r.getAttribute('data-uncounted') === 'tentative').map((r) => r.id).sort()).toEqual(t.map((e) => e.id).sort());
    for (const e of t) {
      expect(text(summary(e.id))).toContain('still to be confirmed');
      expect(row(e.id)!.getAttribute('data-counted')).toBe('false');
      expect(row(e.id)!.getAttribute('data-uncounted')).toBe('tentative');
    }
  });

  it('mentorship sessions are listed with a square, never counted, and no words about it', () => {
    const m = past.filter((e) => e.type === 'mentorship');
    expect(m.length).toBeGreaterThan(0);
    for (const e of m) {
      expect(summary(e.id)!.querySelector('.square')).not.toBeNull();
      expect(summary(e.id)!.querySelector('.entry__status')).toBeNull();
      expect(row(e.id)!.getAttribute('data-uncounted')).toBe('mentorship');
    }
    for (const el of rows) if (el.getAttribute('data-counted') === 'true') expect(el.getAttribute('data-uncounted'), el.id).toBeNull();
  });

  it('writes Livestreamed as one word and the money raised (M16)', () => {
    const live = past.filter((e) => e.livestream);
    expect(live.length).toBeGreaterThan(0);
    for (const e of live) expect(text(row(e.id))).toContain('Livestreamed to León');
    for (const e of past.filter((x) => x.raised)) expect(text(row(e.id))).toContain(`$${e.raised!.toLocaleString('en-US')}+ raised`);
    expect(text(doc.body)).not.toMatch(/live-stream/i);
  });
});

describe('archive: the filters, the chapter among them (spec section 6)', () => {
  const entry = (el: HTMLElement) => ({
    chapter: el.dataset.chapter ?? '', year: el.dataset.year ?? '', type: el.dataset.type ?? '', partner: el.dataset.partner ?? '', venue: el.dataset.venue ?? '',
  });
  const shown = (f: ArchiveFilters) => rows.filter((el) => matches(entry(el), f)).map((el) => el.id);

  it('has a select for chapter, year, kind of place, partner and place, and the live count', () => {
    const labels = [...doc.querySelectorAll('[data-archive-filters] label')].map((l) => text(l.querySelector('.field__label')));
    expect(labels).toEqual(['Chapter', 'Year', 'Type', 'Partner', 'Place']);
    for (const id of ['chapter', 'year', 'type', 'partner', 'venue']) expect(doc.getElementById(`filter-${id}`), id).not.toBeNull();
    expect(doc.getElementById('archive-count')?.getAttribute('aria-live')).toBe('polite');
  });

  it('offers the two chapters by name', () => {
    const options = [...doc.querySelectorAll('#filter-chapter option')].map((o) => [o.getAttribute('value'), text(o)]);
    expect(options).toEqual([['', 'All'], ['south-florida', 'South Florida'], ['groton', 'Notes of Giving (Groton, MA)']]);
  });

  it('groton shows only its own rows, RiverCourt among them; south-florida all the others', () => {
    const past = events.filter((e) => e.date < today);
    const grotonIds = past.filter((e) => chapterOf(e, venues) === 'groton').map((e) => e.id).sort();
    expect(rows.length).toBe(past.length);
    expect(grotonIds).toContain(RC);
    expect(shown({ chapter: 'groton' }).sort()).toEqual(grotonIds);
    const fl = shown({ chapter: 'south-florida' });
    expect(fl.length).toBe(past.length - grotonIds.length);
    expect(fl).not.toContain(RC);
  });
});
