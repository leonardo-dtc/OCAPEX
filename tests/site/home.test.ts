import { describe, expect, it } from 'vitest';
import { decisions } from '../../src/data/decisions';
import { events } from '../../src/data/events';
import { heroPhotos } from '../../src/data/hero-photos';
import { partners } from '../../src/data/partners';
import { people } from '../../src/data/people';
import { stats } from '../../src/data/stats';
import { venues } from '../../src/data/venues';
import { nextConcert, performances, upcoming } from '../../src/lib/archive';
import { chapterOf, totals } from '../../src/lib/chapters';
import { formatDate as dateLine, siteToday } from '../../src/lib/dates';
import { essayNotes } from '../../src/lib/essay-notes';
import { regionMaps } from '../../src/lib/map';
import { resolveStats, statById } from '../../src/lib/stats';
import oldSite from '../fixtures/old-site.json';
import { loadPage, saidText } from './helpers';

const doc = loadPage('index.html');
const today = siteToday();
const resolved = resolveStats(stats, events, partners, today);
const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
/** The site's dates hold together with no-break spaces, which text() reads as plain ones. */
const formatDate = (iso: string) => dateLine(iso).replace(/\s/g, ' ');
const section = (name: string) => doc.querySelector(`[data-section="${name}"]`);

// Leo's first visit (spec section 5.3): sentences 1, 2 and 4 verbatim from his story in people.ts;
// sentence 3 is the tightening Leonardo approved on 2026-11-08.
const BEATS = [
  'In 2022, when I was thirteen, my viola teacher brought me along to perform at a senior living center.',
  'I watched as residents began to smile, sing or hum along, and even get up from their walkers to dance to the melodies they recognized.',
  'What if we could create new performances for young musicians while bringing joy to those who need it?',
  'From this question, OCAPEX was born.',
];

describe('home: hero (spec section 4, as changed 2026-12-22: words on a card over the strip of photos)', () => {
  const hero = section('hero');
  const strip = hero?.querySelector('[aria-roledescription="carousel"]');
  const prints = [...(strip?.querySelectorAll('[data-photo]') ?? [])];

  it('has the H1, exactly', () => {
    expect(text(hero?.querySelector('h1'))).toBe('Student musicians bringing music to those who need it the most');
  });

  it('has one supporting sentence: who we are and where, ages, status and since when', () => {
    const sub = hero?.querySelectorAll('p.hero__sub') ?? [];
    expect(sub.length).toBe(1);
    const line = text(sub[0]);
    expect(line.split(/(?<=[.!?])\s+/).length).toBe(1);
    for (const part of ['Florida and Massachusetts', '5 through 20', 'student-led nonprofit', 'since 2022']) expect(line).toContain(part);
    expect(line).not.toContain('across South Florida');
  });

  it('has exactly two actions: Host a visit (primary) and See every performance (to the Archive)', () => {
    const acts = [...(hero?.querySelectorAll('a') ?? [])];
    expect(acts.map((a) => [text(a), a.getAttribute('href')])).toEqual([
      ['Host a visit', '/host-a-visit.html'],
      ['See every performance', '/archive.html'],
    ]);
    expect(acts[0].classList.contains('btn--primary')).toBe(true);
  });

  it('has nothing else beside the words: no dot strip, no count line', () => {
    expect(hero?.querySelectorAll('.dot, [data-count]').length).toBe(0);
    expect(hero?.querySelectorAll('p').length).toBe(2);
  });

  it('runs the eight photos with the handshake first, each with alt text and its own place and date', () => {
    expect(prints.length).toBe(heroPhotos.length);
    expect(prints.map((p) => p.classList.contains('is-lead'))).toEqual(heroPhotos.map((_, i) => i === 0));
    expect(prints.map((p) => p.querySelector('img')?.getAttribute('alt'))).toEqual(heroPhotos.map((p) => p.alt));
    expect(prints[0].querySelector('img')?.getAttribute('alt')).toMatch(/shakes hands/);
    const captions = prints.map((p) => text(p.querySelector('figcaption')));
    expect(captions[0]).toBe('Aston Gardens at Parkland Commons, Parkland. June 15, 2026.');
    expect(captions[1]).toBe('RiverCourt Residences, Groton, Massachusetts. November 1, 2026.');
    captions.forEach((c, i) => expect(c).toMatch(/^.+\. [A-Z][a-z]+\s\d{1,2},\s20\d\d\.$/));
    expect(captions[7]).toBe('The Arbor at Delray, Delray Beach. November 28, 2026.');
  });

  it('can be paused and moved by hand (WCAG 2.2.2)', () => {
    expect(strip?.getAttribute('aria-label')).toBe('Photos from our visits');
    expect([...(hero?.querySelectorAll('button') ?? [])].map((b) => text(b))).toEqual(['Pause photos', ...heroPhotos.map((_, i) => `Photo ${i + 1} of ${heroPhotos.length}`)]);
  });

  it('loads only the first photo with the page, as AVIF and WebP at high priority', () => {
    const imgs = prints.map((p) => p.querySelector('picture img')!);
    expect(imgs.map((i) => i.getAttribute('loading'))).toEqual(heroPhotos.map((_, i) => (i === 0 ? 'eager' : 'lazy')));
    expect(imgs.map((i) => i.getAttribute('fetchpriority'))).toEqual(heroPhotos.map((_, i) => (i === 0 ? 'high' : null)));
    for (const img of imgs) {
      expect(img.getAttribute('width')).toBeTruthy();
      expect(img.getAttribute('height')).toBeTruthy();
      expect(img.getAttribute('srcset')?.split(',').length).toBeGreaterThanOrEqual(3);
      expect(img.parentElement?.querySelector('source[type="image/avif"]')?.getAttribute('srcset')?.split(',').length).toBeGreaterThanOrEqual(3);
    }
  });

  it('shows no photo twice on the page above the chart', () => {
    const files = [...doc.querySelectorAll('[data-section="hero"] img, [data-section="story"] img, [data-section="why"] img')].map((i) => i.getAttribute('alt'));
    expect(new Set(files).size).toBe(files.length);
  });
});

describe('home: section order', () => {
  it('runs in the spec section 5 order: hero, story, why, chart, numbers, partners, students teaching students, ways in, and give once giving is open', () => {
    const order = [...doc.querySelectorAll<HTMLElement>('[data-section]')].map((s) => s.dataset.section);
    expect(order).toEqual(['hero', 'story', 'why', 'chart', 'numbers', 'partners', 'next-gen', 'ways', ...(decisions.donation.open ? ['give'] : [])]);
  });
});

describe('home: how OCAPEX began', () => {
  const story = section('story');
  const quote = text(story?.querySelector('blockquote'));

  it('has no heading or pencil note over his words, only a name for screen readers (Leonardo, 2026-12-23)', () => {
    expect(story?.querySelector('h2, .hand')).toBeNull();
    expect(story?.getAttribute('aria-label')).toBeTruthy();
  });

  it('tells Leo’s first visit in his words: sentences 1, 2 and 4 verbatim from his published story, 3 as approved', () => {
    const told = BEATS.join(' ');
    expect(quote).toBe(told);
    const published = people.find((p) => p.id === 'leonardo-carvalho')!.story!.join(' ');
    for (const i of [0, 1, 3]) expect(published).toContain(BEATS[i]);
  });

  it('marks what he saw with a pencil, his question with the highlighter, and ends on the sentence itself', () => {
    expect([...(story?.querySelectorAll('blockquote .story__ul') ?? [])].map(text)).toEqual(['a senior living center', 'smile, sing or hum along']);
    expect(text(story?.querySelector('blockquote .story__hl'))).toBe(BEATS[2]);
    // No dot, and no date beside it: the idea was born there, OCAPEX itself later (Leonardo, 2026-12-23).
    expect(story?.querySelector('.dot')).toBeNull();
    expect(text(story)).not.toContain('first concert on record');
  });

  it('has the attribution, Leo’s portrait, the photo that lands on it and the link to his story', () => {
    expect(text(story)).toContain('Leonardo Carvalho, founder, then 13');
    expect(story?.querySelectorAll('.print img').length).toBe(2);
    for (const img of story?.querySelectorAll('.print img') ?? []) expect(img.getAttribute('alt')?.length).toBeGreaterThan(10);
    expect(text(story?.querySelector('a[href="/our-story.html#leo"]'))).toBe("Read Leo's full story");
  });

  it('shows every sentence in the static state (motion dims them only at runtime)', () => {
    expect(story?.querySelectorAll('[hidden], [style]').length).toBe(0);
  });
});

describe('home: why it matters', () => {
  const why = section('why');
  const sources = oldSite.citationUrls;

  it('reads the five sources from the old page', () => {
    expect(sources.length).toBe(5);
  });

  it('links every claim to a source from our-mission.html', () => {
    const external = [...(why?.querySelectorAll('.why__lede a') ?? [])].map((a) => a.getAttribute('href'));
    expect(external.length).toBeGreaterThanOrEqual(2);
    for (const href of external) expect(sources).toContain(href);
  });

  it('is two or three sentences with no hyphens or dashes', () => {
    const lede = text(why?.querySelector('.why__lede'));
    const sentences = lede.split(/(?<=[.!?])\s+/).filter(Boolean);
    expect(sentences.length).toBeGreaterThanOrEqual(2);
    expect(sentences.length).toBeLessThanOrEqual(3);
    expect(lede).not.toMatch(/[-‐‑‒–—]/);
  });

  it('is headed Why it matters, beside a photograph', () => {
    expect(text(why?.querySelector('h2'))).toBe('Why it matters');
    expect(why?.querySelector('.print img')?.getAttribute('alt')?.length).toBeGreaterThan(10);
  });

  it('links to more on Our Story', () => {
    expect(text(why?.querySelector('a[href="/our-story.html#why"]'))).toContain('More on why music matters');
  });
});

// The site is built and tested with the real date (CI runs weekly), so every expectation here that
// a day can change (the next concert, the dashed dots, "this year") comes from the data and today.
// The exact sentences for one fixed day are pinned in tests/unit/essay.test.ts.
describe('home: the essay chart', () => {
  const chart = section('chart');
  const perf = events.filter((e) => e.type !== 'mentorship');
  const note = (view: string) => text(chart?.querySelector(`.essay__note[data-note="${view}"]`));
  const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const next = nextConcert(events, today);
  const maybes = perf.filter((e) => e.date < today && e.status === 'tentative');
  const groton = perf.filter((e) => chapterOf(e, venues) === 'groton');

  it('is headed Our performances', () => {
    expect(text(chart?.querySelector('h2'))).toBe('Our performances');
  });

  it('server-renders one dot per performance and per upcoming or tentative event, mentorship excluded, each labelled', () => {
    const dots = [...(chart?.querySelectorAll('.g-dots .dot-btn') ?? [])];
    expect(dots.length).toBe(perf.length);
    for (const e of perf) expect(dots.some((d) => d.getAttribute('aria-label')?.includes(e.title)), e.id).toBe(true);
    expect(dots.filter((d) => d.getAttribute('tabindex') === '0').length).toBe(1);
    expect(dots.filter((d) => d.classList.contains('is-next')).length).toBe(upcoming(events, today).filter((e) => e.type !== 'mentorship').length);
    expect(chart?.querySelector('.g-dots')?.closest('.g-stage')?.getAttribute('role')).toBe('group');
  });

  it('hides the picture until the script lays it out, and says so without JavaScript', () => {
    expect(chart?.querySelector('.graphic')?.hasAttribute('hidden')).toBe(true);
    expect(text(chart?.querySelector('noscript'))).toContain('The chart needs JavaScript');
  });

  it('has the controls: Year, Type, Map, Find a place and Replay', () => {
    expect([...(chart?.querySelectorAll('.seg button') ?? [])].map(text)).toEqual(['Year', 'Type', 'Map']);
    const options = [...(chart?.querySelectorAll('select[data-place] option') ?? [])];
    const places = new Set(performances(events, today).map((e) => e.venueId)).size;
    expect(text(options[0])).toBe(`Find a place (all ${places})`);
    expect(options.length).toBe(places + 1);
    expect(text(chart?.querySelector('button[data-replay]'))).toBe('Replay');
  });

  it('says one short note per view, Year first, instead of steps to scroll through', () => {
    expect(chart?.querySelectorAll('.step').length).toBe(0);
    const notes = JSON.parse(JSON.stringify(essayNotes(events, venues, regionMaps(events, venues, today), today)).replace(/\u00a0/g, ' ')) as ReturnType<typeof essayNotes>;
    expect([...(chart?.querySelectorAll('.essay__note') ?? [])].map((n) => n.getAttribute('data-note'))).toEqual(['year', 'kind', 'map']);
    expect(note('year')).toBe(notes.year.join(''));
    expect(note('kind')).toBe(notes.kind.join(''));
    expect(note('map')).toBe(notes.map.join(''));
  });

  it('counts the last two years and the places from the data', () => {
    const played = performances(events, today);
    const years = [...new Set(played.map((e) => e.date.slice(0, 4)))].sort().slice(-2);
    for (const y of years) expect(note('year')).toContain(`${played.filter((e) => e.date.startsWith(y)).length}`);
    const { places, states } = totals(events, venues, today);
    expect(note('map')).toContain(`We have played in ${places} places in ${WORDS[states]} states`);
  });

  it('describes each mark in the legend: care communities, public stages, dashed, and the ring while a concert is on the calendar', () => {
    expect([...(chart?.querySelectorAll('.essay__legend li') ?? [])].map(text)).toEqual([
      'In a care community',
      'On a public stage',
      ...(maybes.length ? ['Still to be confirmed'] : []),
      ...(next ? ['Our next concert'] : []),
    ]);
  });

  it('accounts for every dot the map tray holds, the ones not played yet too', () => {
    const model = JSON.parse(chart?.querySelector('script[data-essay-model]')?.textContent ?? '{}');
    const tray: { venue: string; status: string }[] = model.dots.filter((d: { pin: unknown }) => !d.pin);
    for (const d of tray) expect(note('map'), d.venue).toContain(d.venue);
  });

  it('never repeats a city the venue name already ends with, in the dots’ labels and tooltips or the list', () => {
    const repeats = venues.filter((v) => v.name.endsWith(v.city));
    expect(repeats.length).toBeGreaterThan(0);
    const said = saidText(doc);
    for (const v of repeats) expect(said.includes(`${v.name}, ${v.city}`), v.id).toBe(false);
  });

  it('spells out Massachusetts, never Mass.', () => {
    expect(chart?.innerHTML).not.toMatch(/\bMass\./);
    expect(text(chart?.querySelector('[data-lab="away"]'))).toBe('Groton,Massachusetts');
  });

  it('labels the map panels, the second one exactly Massachusetts', () => {
    expect(text(chart?.querySelector('[data-lab="main"]'))).toBe('South Florida');
    expect(text(chart?.querySelector('[data-lab="inset"]'))).toBe('Delray Beach and Boca Raton, enlarged');
    expect(text(chart?.querySelector('[data-lab="ma"]'))).toBe('Massachusetts');
    expect(chart?.querySelectorAll('.g-map svg').length).toBe(3);
  });

  it('leaves the full list to the Archive, and says so with and without JavaScript', () => {
    expect(chart?.querySelector('details.all')).toBeNull();
    expect(chart?.querySelector('.chart__more a')?.getAttribute('href')).toBe('/archive.html');
    expect(text(chart?.querySelector('noscript'))).toBe('The chart needs JavaScript. Every performance is listed in the Archive.');
  });

  it('carries its layout model as JSON, one entry per dot', () => {
    const model = JSON.parse(chart?.querySelector('script[data-essay-model]')?.textContent ?? '{}');
    expect(model.dots.length).toBe(perf.length);
    expect(model.dots.filter((d: { region: string }) => d.region === 'ma').length).toBe(groton.length);
  });
});

describe('home: the numbers', () => {
  const nums = section('numbers');

  it('is headed The numbers', () => {
    expect(text(nums?.querySelector('h2'))).toBe('The numbers');
  });

  it.each(['musicians', 'performances', 'pieces', 'reached', 'partners25', 'participations', 'hours', 'raised2026'])(
    'writes the %s figure into the paragraph, counted in a prefilled slot, the figure itself for screen readers',
    (id) => {
      const display = statById(resolved, id).display;
      const n = nums?.querySelector(`p [data-stat="${id}"]`);
      expect(text(n?.querySelector('.sr-only'))).toBe(display);
      const slot = n?.querySelector('[data-count]');
      expect(text(slot)).toBe(display);
      expect(slot?.getAttribute('aria-hidden')).toBe('true');
    },
  );

  it('has no as-of dates and no note (Leonardo, 2026-12-23)', () => {
    expect(text(nums)).not.toMatch(/as of|a note on/i);
    expect(nums?.querySelector('a')).toBeNull();
  });

  it('is sentences, not a stat grid', () => {
    expect(nums?.querySelectorAll('.stat, .num, dl, table').length).toBe(0);
    expect(nums?.querySelectorAll('p.numbers__sum').length).toBe(3);
  });
});

describe('home: partners', () => {
  const p = section('partners');

  it('has a card for each partner, each with a photo and a link to its Impact chapter', () => {
    for (const id of ['ann-storck', 'imagina']) {
      const card = p?.querySelector(`[data-partner="${id}"]`);
      expect(card, id).not.toBeNull();
      expect(card?.querySelector('img')?.getAttribute('alt'), id).toBeTruthy();
      expect(card?.querySelector(`a[href="/impact.html#${id}"]`), id).not.toBeNull();
    }
  });

  it('tells the Imagina story with the headline figure and links its giving page', () => {
    const card = p?.querySelector('[data-partner="imagina"]');
    expect(text(card)).toContain('We have raised $13,500+ in 2026 across two benefit concerts');
    expect(text(card)).toContain('León');
    const giving = partners.find((x) => x.id === 'imagina')!.givingUrl!;
    expect(card?.querySelector(`a[href="${giving}"]`)).not.toBeNull();
  });

  it('tells the Ann Storck story', () => {
    expect(text(p?.querySelector('[data-partner="ann-storck"]'))).toContain('rarely get visitors');
  });

  it('gives each partner its dot row, one dot per performance with them, each opening it in the Archive', () => {
    for (const id of ['ann-storck', 'imagina'] as const) {
      const theirs = events.filter((e) => e.partnerId === id && e.type !== 'mentorship');
      const dots = [...(p?.querySelectorAll(`[data-partner="${id}"] .partner__row a.dot-btn`) ?? [])];
      expect(dots.map((a) => a.getAttribute('href')).sort(), id).toEqual(theirs.map((e) => `/archive.html#${e.id}`).sort());
      for (const a of dots) expect(a.getAttribute('aria-label')?.length).toBeGreaterThan(20);
    }
    expect(text(p?.querySelector('h2'))).toBe('Our partners');
  });
});

describe('home: the next generation', () => {
  const ng = section('next-gen');
  const video = ng?.querySelector('video');

  it('has a click to play video, never autoplaying', () => {
    expect(video).not.toBeNull();
    expect(video?.hasAttribute('autoplay')).toBe(false);
    expect(video?.hasAttribute('controls')).toBe(true);
    expect(video?.getAttribute('preload')).toBe('none');
    expect(video?.getAttribute('poster')).toBeTruthy();
    expect(video?.getAttribute('src') ?? video?.querySelector('source')?.getAttribute('src')).toMatch(/\.mp4$/);
  });

  it('names the first session, with the square that marks it is not a concert', () => {
    expect(text(ng)).toContain('The first Music Mentorship session was in Pembroke Pines, Florida, on August 22, 2026.');
    expect(ng?.querySelector('.square[aria-hidden="true"]')).not.toBeNull();
    expect(ng?.querySelector('figcaption.print__caption')).not.toBeNull();
  });

  it('has Leo’s line, verbatim from his story, and the join link', () => {
    const quote = text(ng?.querySelector('blockquote'));
    expect(quote).toContain('Some of them step onto a stage for the first time through our organization, starting out shy and timid.');
    expect(people.find((p) => p.id === 'leonardo-carvalho')!.story!.join(' ')).toContain(quote);
    expect(text(ng?.querySelector('a[href="/join.html"]'))).toContain('Join as a musician or mentor');
  });
});

describe('home: get involved', () => {
  const ways = section('ways');

  it('is three sentences in audience order, each with its own mark, not identical cards', () => {
    expect(ways?.getAttribute('aria-label')).toBe('Get involved');
    const items = [...(ways?.querySelectorAll('.way') ?? [])];
    expect(items.length).toBe(3);
    expect(items.map((li) => li.querySelector('.way__line a')?.getAttribute('href'))).toEqual(['/impact.html', '/host-a-visit.html', '/join.html']);
    expect(items.map((li) => text(li.querySelector('.way__line a')))).toEqual(['see the full record', 'host a visit', 'join us']);
    const marks = items.map((li) => li.querySelector('.way__mark')?.className.replace('way__mark', '').trim());
    expect(new Set(marks).size).toBe(3);
  });

  it('marks hosting a visit with the ring, the chart’s mark for our next concert, and says it in those words', () => {
    const host = ways?.querySelector('.way--2');
    expect(host?.querySelector('.way__mark')?.classList.contains('dot--ring')).toBe(true);
    expect(text(host)).toContain('Your community could host our next concert!');
    expect(text(ways)).not.toMatch(/hollow/i);
  });

  it('books by text message, in South Florida or near Groton, Massachusetts', () => {
    expect(text(ways)).toContain('in South Florida or near Groton, Massachusetts');
    expect(ways?.querySelector('a[href^="sms:+17867866003"]')).not.toBeNull();
  });
});

describe.runIf(decisions.donation.open)('home: give', () => {
  const give = section('give');

  it('is the ink band, with the donation box and the Scan to give card', () => {
    expect(give?.classList.contains('on-ink')).toBe(true);
    expect(give?.querySelector('#give-btn')).not.toBeNull();
    expect(give?.querySelector('#give-other')).not.toBeNull();
    expect(text(give?.querySelector('h3'))).toBe('Scan to give');
    expect(give?.querySelector('svg.qr[role="img"]')).not.toBeNull();
    expect(text(give)).toContain('ocapex.com/donate');
  });

  it('makes no claim but the 501(c)(3) line', () => {
    expect(text(give)).toContain('OCAPEX is a student-led 501(c)(3) nonprofit.');
    expect(text(give)).not.toMatch(/\btax[- ]deductible\b|\bEIN\b|\bmatch/i);
  });
});

describe('home: copy', () => {
  const body = text(doc.body);

  it('never shows the old money figure', () => {
    expect(body).not.toMatch(/\$?10,000/);
  });

  it('never glues two sentences together inside a paragraph', () => {
    for (const p of doc.querySelectorAll('main p')) expect(text(p)).not.toMatch(/[a-z][.!?][A-Z][a-z]/);
  });

  it('spells the organization OCAPEX', () => {
    expect(body).not.toMatch(/OC Apex/i);
  });

  it('names the second chapter Groton, Massachusetts, never Groton, MA, and never says across South Florida', () => {
    expect(body).not.toContain('Groton, MA');
    expect(body).not.toContain('across South Florida');
  });

  it('has no section for the two dots at the end of the line', () => {
    expect(body).not.toContain('The two dots at the end of the line');
  });
});

describe('home: the chart picker’s sliding highlight', () => {
  it('sizes the labels’ copies with the buttons at every width, so they lie exactly over them', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync('src/styles/controls.css', 'utf8');
    const rules = [...css.matchAll(/^\s*(\.seg button[^{:[]*)\{([^}]*)\}/gm)];
    expect(rules.length).toBeGreaterThan(0);
    for (const [, selector, body] of rules) {
      if (/padding|font/.test(body)) expect(selector).toContain('.seg__on');
    }
  });
  it('copies the buttons’ labels exactly, out of sight of screen readers', () => {
    const seg = doc.querySelector('.seg');
    const glide = seg?.querySelector('[data-glide]');
    expect(glide?.getAttribute('aria-hidden')).toBe('true');
    expect([...(glide?.querySelectorAll('.seg__on') ?? [])].map(text)).toEqual([...(seg?.querySelectorAll('button') ?? [])].map(text));
  });
});

describe('home: tilted photos (2026-12-22)', () => {
  it('gives every photo and clip below the hero the white print border', () => {
    // The hero's photos stand straight, edge to edge, with the same white between them.
    const media = [...doc.querySelectorAll('main img, main video')].filter((m) => !m.closest('[data-section="hero"]'));
    expect(media.length).toBeGreaterThanOrEqual(5);
    for (const m of media) expect(m.closest('.print--tilt, .print--tilt-r'), m.outerHTML.slice(0, 120)).not.toBeNull();
  });
});
