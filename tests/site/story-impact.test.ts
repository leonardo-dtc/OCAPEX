import { describe, expect, it } from 'vitest';
import { decisions } from '../../src/data/decisions';
import { events } from '../../src/data/events';
import { milestones } from '../../src/data/milestones';
import { partners } from '../../src/data/partners';
import { people } from '../../src/data/people';
import { stats } from '../../src/data/stats';
import { venues } from '../../src/data/venues';
import { performances } from '../../src/lib/archive';
import { totals } from '../../src/lib/chapters';
import { formatDate as dateLine, siteToday, yearOf } from '../../src/lib/dates';
import { eventPhotos } from '../../src/lib/photos';
import { placePanels, placesLead } from '../../src/lib/map';
import { overValue, resolveStats, statById } from '../../src/lib/stats';
import { entrySortKey, timeline } from '../../src/lib/timeline';
import oldSite from '../fixtures/old-site.json';
import { loadPage } from './helpers';

const today = siteToday();
const resolved = resolveStats(stats, events, partners, today);
const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
/** The site's dates hold together with no-break spaces, which text() reads as plain ones. */
const formatDate = (iso: string) => dateLine(iso).replace(/\s/g, ' ');
const DASHES = /[-‐‑‒–—]/;
const venueOf = (id: string) => venues.find((v) => v.id === id)!;
const pastTentative = (id: string) => events.some((e) => e.id === id && e.status === 'tentative' && e.date < today);

describe('our story', () => {
  const doc = loadPage('our-story.html');
  const leo = doc.getElementById('leo');
  const perf = statById(resolved, 'performances');
  const raised = statById(resolved, 'raised2026');

  it('has the four anchors', () => {
    for (const id of ['leo', 'timeline', 'values', 'why']) expect(doc.getElementById(id), id).not.toBeNull();
  });

  it('marks Our Story as the current page', () => {
    expect(doc.querySelector('header.site-header nav a[aria-current="page"]')?.getAttribute('href')).toBe('/our-story.html');
  });

  describe('mission', () => {
    it('is the verbatim mission statement from our-mission.html', () => {
      const mission = oldSite.missionStatement;
      expect(mission.startsWith('OCAPEX is dedicated to using music as a powerful tool')).toBe(true);
      expect(text(doc.querySelector('[data-mission]'))).toBe(mission);
    });
  });

  describe('#leo', () => {
    it('opens his story with the first visit', () => {
      expect(text(leo)).toContain('In 2022, when I was thirteen, my viola teacher brought me along');
    });

    it('carries the two approved figure updates and no old money figure', () => {
      expect(text(leo)).toContain(`over ${overValue(perf).toLocaleString('en-US')} community performances`);
      expect(text(leo)).toContain(`more than $${raised.value.toLocaleString('en-US')} in 2026`);
      expect(text(leo)).toContain('more than $13,500 in 2026 for the children');
      expect(text(leo)).not.toMatch(/10,000/);
    });

    it('says "over N", never "over N+": the word already carries the plus', () => {
      expect(text(leo)).not.toMatch(/over [\d,]+\+/);
      expect(text(leo)).not.toContain('over 50+');
    });

    it('is otherwise his story verbatim, paragraph by paragraph', () => {
      const story = people.find((p) => p.id === 'leonardo-carvalho')!.story!;
      const expected = story.map((p) =>
        p
          .replace('over 50 community performances', `over ${overValue(perf).toLocaleString('en-US')} community performances`)
          .replace('raise more than $10,000 for the children', `raise more than $${raised.value.toLocaleString('en-US')} in 2026 for the children`),
      );
      const rendered = [...(leo?.querySelectorAll('.essay > p') ?? [])].map(text);
      expect(rendered).toEqual(expected);
    });

    it('sets the logo’s orange note after "OCAPEX was born."', () => {
      const born = [...(leo?.querySelectorAll('.essay > p') ?? [])].find((p) => text(p) === 'From this question, OCAPEX was born.');
      expect(born?.querySelector('svg[aria-hidden="true"] ellipse')).not.toBeNull();
    });

    it('has his photo', () => {
      const img = leo?.querySelector('img');
      expect(img?.getAttribute('alt')).toContain('Leonardo Carvalho');
      expect(img?.getAttribute('width')).toBeTruthy();
      expect(img?.getAttribute('height')).toBeTruthy();
    });

    it('sets one paragraph large and highlighted where it falls, and never repeats it', () => {
      const pulls = [...(leo?.querySelectorAll('.essay > p.pull') ?? [])];
      expect(pulls.length).toBe(1);
      expect(text(pulls[0])).toMatch(/^I have found out that music does not just mean performing/);
      expect(pulls[0].querySelector('.essay__hl')).not.toBeNull();
      expect(pulls[0].closest('[aria-hidden]')).toBeNull();
      expect(leo?.querySelector('.pull-quote')).toBeNull();
      expect(text(leo).split('I have found out that music does not just mean performing').length).toBe(2);
    });

    it('tells how it started with his siblings, and thanks them and his parents', () => {
      const paras = [...(leo?.querySelectorAll('.essay > p') ?? [])].map(text);
      const born = paras.indexOf('From this question, OCAPEX was born.');
      expect(paras[born + 1]).toMatch(/^It started with me and my siblings\./);
      expect(paras[born + 2]).toMatch(/^After our initial performance, I recognized the potential for expansion of our group\. As such, I started reaching out/);
      const opportunities = paras.findIndex((p) => p.startsWith('However, among the most purposeful opportunities'));
      expect(paras[opportunities + 1]).toMatch(/^I wanted to thank my brother and sister/);
      expect(paras[opportunities + 1]).toContain('my parents');
    });
  });

  describe('#timeline', () => {
    const tl = doc.getElementById('timeline');
    const rows = [...(tl?.querySelectorAll('[data-date]') ?? [])];
    const expected = timeline(milestones, events, venues, today);

    it('renders every timeline entry from the data', () => {
      expect(rows.length).toBe(expected.length);
      expect(rows.length).toBeGreaterThan(5);
    });

    it('runs oldest first, in the order the data gives', () => {
      expect(rows.map((r) => r.getAttribute('data-date'))).toEqual(expected.map((e) => e.date));
      const keys = expected.map(entrySortKey);
      expect(keys).toEqual([...keys].sort());
    });

    it('starts with the first performance, Nov 25 2022 at Grand Villa, and the founding just after it', () => {
      expect(rows[0].hasAttribute('data-event')).toBe(true);
      expect(text(rows[0])).toContain('First performance');
      expect(text(rows[0])).toContain('November 25, 2022');
      expect(text(rows[0])).toContain('Grand Villa of Boynton Beach');
      expect(rows[1].hasAttribute('data-event')).toBe(false);
      expect(text(rows[1])).toContain('OCAPEX founded');
      expect(rows[1].getAttribute('data-date')).toBe('2022');
    });

    it('includes every featured event except past tentative ones (R40), each linking to the Archive', () => {
      const shown = rows.map((r) => r.getAttribute('data-event')).filter(Boolean);
      for (const e of events.filter((x) => x.featured)) {
        if (pastTentative(e.id)) expect(shown, e.id).not.toContain(e.id);
        else expect(shown, e.id).toContain(e.id);
      }
      for (const id of shown) {
        expect(pastTentative(id!), id!).toBe(false);
        const row = rows.find((r) => r.getAttribute('data-event') === id)!;
        expect(row.querySelector(`a[href="/archive.html#${id}"]`), id!).not.toBeNull();
      }
    });

    it('shows the first hospital performance and the first mentorship session', () => {
      const firstHospital = performances(events, today)
        .filter((e) => venueOf(e.venueId).venueType === 'hospital')
        .at(-1)!;
      const row = rows.find((r) => r.getAttribute('data-event') === firstHospital.id);
      expect(text(row)).toContain('First hospital performance on record');
      expect(text(row)).toContain(formatDate(firstHospital.date));
      expect(text(tl)).toContain('First Music Mentorship session');
    });

    it('keeps any milestone count of listed performances in step with the Archive', () => {
      for (const r of rows.filter((x) => !x.hasAttribute('data-event'))) {
        const m = /(\d+) listed performances/.exec(text(r));
        if (!m) continue;
        const year = yearOf(r.getAttribute('data-date')!);
        expect(Number(m[1])).toBe(performances(events, today).filter((e) => yearOf(e.date) === year).length);
      }
    });

    it("links the second chapter's milestone to its first concert in the Archive", () => {
      const m = milestones.find((x) => x.title === 'A second chapter, Notes of Giving, opens in Groton, Massachusetts')!;
      const row = rows.find((r) => text(r).includes(m.title))!;
      expect(row.getAttribute('data-date')).toBe('2026-11-01');
      expect(row.querySelector(`a[href="/archive.html#${m.eventId}"]`)).not.toBeNull();
      expect(text(row)).toContain('First concert: RiverCourt Residences, November 1, 2026.');
    });

    it("marks each concert with the chart's dot, a session with the square, and no milestone", () => {
      for (const r of rows) {
        const mark = r.querySelector('.tl__mark > *');
        const id = r.getAttribute('data-event');
        if (!id) { expect(mark, text(r)).toBeNull(); continue; }
        const e = events.find((x) => x.id === id)!;
        const cls = mark?.getAttribute('class') ?? '';
        if (e.type === 'mentorship') expect(cls).toBe('square');
        else if (e.date >= today) expect(cls).toBe('dot dot--ring');
        else expect(cls).toMatch(/^dot( dot--stage)?$/);
      }
    });
  });

  describe('#values', () => {
    const items = [...(doc.getElementById('values')?.querySelectorAll('.value') ?? [])];

    it('lists the six values in OCAPEX order', () => {
      expect(items.map((v) => text(v.querySelector('.value__name')))).toEqual([
        'Opportunity', 'Compassion', 'Action', 'Purpose', 'Empowerment', 'eXperience',
      ]);
      expect(items.map((v) => text(v.querySelector('.value__initial'))).join('')).toBe('OCAPEX');
    });

    it('gives each value one sentence, with no hyphens or dashes', () => {
      for (const v of items) {
        const s = text(v.querySelector('.value__text'));
        expect(s.split(/(?<=[.!?])\s+/).filter(Boolean).length, s).toBe(1);
        expect(s, s).not.toMatch(DASHES);
      }
    });
  });

  describe('#why', () => {
    const why = doc.getElementById('why');
    const sources = oldSite.citationUrls;

    it('has five outbound citation links: the five sources from our-mission.html', () => {
      expect(sources.length).toBe(5);
      const outbound = [...(why?.querySelectorAll('a[href^="http"]') ?? [])].map((a) => a.getAttribute('href'));
      expect(outbound.length).toBe(5);
      expect(new Set(outbound)).toEqual(new Set(sources));
    });

    it('pairs each finding with exactly one source', () => {
      const findings = [...(why?.querySelectorAll('.finding') ?? [])];
      expect(findings.length).toBe(5);
      for (const f of findings) expect(f.querySelectorAll('a[href^="http"]').length).toBe(1);
    });

    it('states the 39 percent figure as an association from one named study', () => {
      const f = [...(why?.querySelectorAll('.finding') ?? [])].find((x) => text(x).includes('39 percent'))!;
      expect(f).toBeDefined();
      expect(text(f)).toContain('International Journal of Geriatric Psychiatry');
      expect(text(f)).toContain('were associated with a 39 percent lower risk');
      expect(f.querySelector('a')?.getAttribute('href')).toBe('https://www.alzinfo.org/articles/research/listening-to-music-may-cut-dementia-risk/');
    });

    it('drops claims no source supports', () => {
      expect(text(why)).not.toMatch(/musical memory/i);
      expect(text(why)).not.toMatch(/lower the risk of dementia by 39/i);
    });

    it('keeps its prose free of hyphens and dashes', () => {
      for (const p of why?.querySelectorAll('.finding__claim, .why__intro, .why__close') ?? []) {
        expect(text(p), text(p)).not.toMatch(DASHES);
      }
    });
  });
});

describe('impact', () => {
  const doc = loadPage('impact.html');
  const declared = resolved.filter((s) => s.id !== 'raised2026');

  it('has its anchors', () => {
    for (const id of ['numbers', 'how-we-count', 'places', 'partners', 'ann-storck', 'imagina']) expect(doc.getElementById(id), id).not.toBeNull();
  });

  it('marks Impact as the current page', () => {
    expect(doc.querySelector('header.site-header nav a[aria-current="page"]')?.getAttribute('href')).toBe('/impact.html');
  });

  describe('#numbers', () => {
    const numbers = doc.getElementById('numbers');

    it('is the numbers paragraph: every figure in a sentence, counted up in a prefilled slot', () => {
      expect(text(numbers?.querySelector('h2'))).toBe('The numbers');
      for (const s of resolved) {
        const el = numbers?.querySelector(`[data-stat="${s.id}"]`);
        expect(el, s.id).not.toBeNull();
        expect(text(el?.querySelector('[data-count]')), s.id).toBe(s.display);
      }
      expect(numbers?.querySelectorAll('.stat, .numbers__grid > .stat').length).toBe(0);
      expect(text(numbers)).not.toMatch(/as of/i);
    });

  });

  describe('#how-we-count', () => {
    const how = doc.getElementById('how-we-count');
    const items = [...(how?.querySelectorAll('[data-count-row]') ?? [])];

    it('says once what date the declared figures are as of', () => {
      expect(new Set(declared.map((s) => s.asOf)).size).toBe(1);
      expect(text(how)).toContain(`The figures we declare are as of ${formatDate(declared[0].asOf)}, as the website is updated by student musicians`);
    });

    it('lists every figure in data order, with no date of its own', () => {
      expect(items.map((r) => r.getAttribute('data-count-row'))).toEqual(stats.map((s) => s.id));
      for (const el of items) {
        const s = statById(resolved, el.getAttribute('data-count-row')!);
        expect(text(el.querySelector('.count-row__n'))).toBe(s.display);
        expect(text(el)).not.toMatch(/as of/i);
      }
    });

    it('holds no unfinished words', () => {
      for (const el of items) expect(text(el)).not.toMatch(/(TBD|TODO|pending|coming soon|placeholder)/i);
    });

    it('links each derived figure to the Archive, with its derived count', () => {
      for (const el of items) {
        const s = statById(resolved, el.getAttribute('data-count-row')!);
        const link = el.querySelector('a[href^="/archive.html"]');
        if (!s.derivedFrom) expect(link, s.id).toBeNull();
        else {
          expect(link, s.id).not.toBeNull();
          if (s.derivedFrom === 'performances') expect(text(link)).toBe(`${s.derivedCount} listed in the Archive`);
        }
      }
    });

    it('is a list, not a big-number grid', () => {
      expect(how?.querySelector('ol')).not.toBeNull();
      expect(how?.querySelectorAll('.stat').length).toBe(0);
    });
  });

  describe('#places: where we play, by chapter', () => {
    const places = doc.getElementById('places');
    const panels = placePanels(events, venues, today);

    it('draws the two regions as separate panels, the second labelled exactly Massachusetts', () => {
      const labels = [...(places?.querySelectorAll('[data-region]') ?? [])].map((f) => [f.getAttribute('data-region'), text(f.querySelector('.places__label'))]);
      expect(labels).toEqual([['south-florida', 'South Florida'], ['massachusetts', 'Massachusetts']]);
      expect(places?.querySelectorAll('[data-region] svg').length).toBe(2);
    });

    it('has one dot per mapped place, sized by visits, each opening that place in the Archive', () => {
      for (const panel of panels) {
        const fig = places?.querySelector(`[data-region="${panel.id}"]`);
        const pins = [...(fig?.querySelectorAll('a.pin') ?? [])];
        expect(pins.map((a) => a.getAttribute('href')).sort(), panel.id).toEqual(panel.pins.map((p) => `/archive.html?venue=${p.venue.id}#list`).sort());
        for (const p of panel.pins) {
          const a = fig!.querySelector(`a.pin[href="/archive.html?venue=${p.venue.id}#list"]`)!;
          expect(a.querySelector('circle.pin__dot')?.getAttribute('r')).toBe(String(p.r));
          expect(a.getAttribute('aria-label')).toContain(`${p.count} ${p.count === 1 ? 'visit' : 'visits'}`);
        }
      }
    });

    it('lists the places under South Florida and Groton, Massachusetts, most visits first', () => {
      const lists = [...(places?.querySelectorAll('[data-chapter-list]') ?? [])];
      expect(lists.map((l) => text(l.querySelector('h3')))).toEqual(['South Florida', 'Groton, Massachusetts']);
      lists.forEach((list, i) => {
        const items = [...list.querySelectorAll('[data-venue]')];
        expect(items.map((r) => r.getAttribute('data-venue'))).toEqual(panels[i].places.map((p) => p.venue.id));
        panels[i].places.forEach(({ venue, count }, j) => {
          expect(text(items[j])).toContain(venue.name);
          expect(text(items[j])).toContain(`${count} ${count === 1 ? 'visit' : 'visits'}`);
          expect(items[j].querySelector(`a[href="/archive.html?venue=${venue.id}#list"]`)).not.toBeNull();
        });
      });
      expect(text(lists[1])).toContain('RiverCourt Residences');
      expect(text(lists[1])).toContain('Groton, MA');
    });

    it('counts places from the data, in two states, each count agreeing with its words', () => {
      // From the data and today: a concert played or confirmed changes them (tests/unit/map.test.ts pins the words).
      const visits = new Map<string, number>();
      for (const e of performances(events, today)) visits.set(e.venueId, (visits.get(e.venueId) ?? 0) + 1);
      const returning = [...visits.values()].filter((n) => n >= 3).length;
      const { places: n, states } = totals(events, venues, today);
      expect(states).toBe(2);
      expect(text(places)).toContain(placesLead({ places: n, states, returning }));
    });
  });

  describe('#partners', () => {
    it.each(partners.map((p) => [p.id]))('%s chapter lists its concerts oldest first, linking to the Archive', (id) => {
      const ch = doc.getElementById(id);
      const partner = partners.find((p) => p.id === id)!;
      expect(text(ch?.querySelector('h3'))).toBe(partner.name);
      expect(text(ch)).toContain(partner.description);
      const mine = events
        .filter((e) => e.partnerId === id && !pastTentative(e.id))
        .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
      const rows = [...(ch?.querySelectorAll('[data-concert]') ?? [])];
      expect(rows.map((r) => r.getAttribute('data-concert'))).toEqual(mine.map((e) => e.id));
      for (const e of mine) {
        const row = rows.find((r) => r.getAttribute('data-concert') === e.id)!;
        expect(text(row)).toContain(formatDate(e.date));
        expect(row.querySelector(`a[href="/archive.html#${e.id}"]`)).not.toBeNull();
        if (e.status === 'tentative') expect(text(row)).toContain('Planned');
      }
    });

    it.each(partners.map((p) => [p.id]))('%s chapter has a photo series grouped by event', (id) => {
      const ch = doc.getElementById(id);
      const withPhotos = events.filter((e) => e.partnerId === id && !pastTentative(e.id) && eventPhotos(e.id).length > 0);
      expect(withPhotos.length).toBeGreaterThan(0);
      const groups = new Set([...(ch?.querySelectorAll('.photo-thumb') ?? [])].map((b) => b.getAttribute('data-group')));
      expect(groups).toEqual(new Set(withPhotos.map((e) => e.id)));
    });

    it('tells the Imagina story with both benefit totals, León and the giving link', () => {
      const im = doc.getElementById('imagina');
      expect(text(im)).toContain('$5,000+');
      expect(text(im)).toContain('$8,500+');
      expect(text(im)).toContain('León');
      const giving = partners.find((p) => p.id === 'imagina')!.givingUrl!;
      expect(text(im?.querySelector(`a[href="${giving}"]`))).toContain('Support');
    });

    it('shows a giving link only where the partner has one', () => {
      for (const p of partners.filter((x) => !x.givingUrl)) {
        expect(text(doc.getElementById(p.id))).not.toMatch(/Support /);
      }
    });
  });

  describe('transparency', () => {
    it('shows the EIN', () => {
      expect(text(doc.body)).toContain(decisions.ein);
    });

    it('says OCAPEX raises money for its partners, and nothing about its own costs yet', () => {
      const t = text(doc.getElementById('transparency'));
      expect(t).toContain('OCAPEX only raises money for its partners and charitable causes.');
      expect(t).toContain('501(c)(3)');
      expect(t).toContain(statById(resolved, 'raised2026').display);
      expect(t).not.toMatch(/\b(costs?|expenses?|overhead)\b/i);
    });
  });

  it('writes each benefit concert’s sum with a plus, as Leonardo asked', () => {
    const sums = [...doc.querySelectorAll('#transparency .ticket__sum')].map(text);
    const raisedThisYear = events.filter((e) => e.date.startsWith('2026') && e.status === 'confirmed' && (e.raised ?? 0) > 0);
    expect(sums.sort()).toEqual(raisedThisYear.map((e) => `$${e.raised!.toLocaleString('en-US')}+`).sort());
    expect(sums.length).toBeGreaterThan(0);
  });

  it('keeps the lightbox outside main', () => {
    expect(doc.getElementById('lightbox')).not.toBeNull();
    expect(doc.querySelector('main #lightbox')).toBeNull();
  });
});
