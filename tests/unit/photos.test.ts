// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import old from '../fixtures/old-site.json';
import { events as record } from '../fixtures/record';
import { events } from '../../src/data/events';
import { venues } from '../../src/data/venues';
import { heroPhotos } from '../../src/data/hero-photos';
import manifest from '../../src/data/photos.json';
import { initLightbox, overThumb } from '../../src/scripts/lightbox';
import { readdirSync, readFileSync } from 'node:fs';
import { people } from '../../src/data/people';
import { eventPhotos, photo } from '../../src/lib/photos';

const root = process.cwd();
const entries = Object.entries(manifest as Record<string, { file: string; alt: string }[]>);

describe('photos manifest', () => {
  it('keys are all event ids', () => {
    const ids = new Set(events.map((e) => e.id));
    for (const [id] of entries) expect(ids.has(id), id).toBe(true);
  });
  it('every file exists under src/assets/photos', () => {
    for (const [, list] of entries)
      for (const p of list) expect(existsSync(join(root, 'src/assets/photos', p.file)), p.file).toBe(true);
  });
  it('every alt is non-empty', () => {
    for (const [, list] of entries) for (const p of list) expect(p.alt.trim().length, p.file).toBeGreaterThan(0);
  });
  it('alts hold decoded characters, never HTML entities (Astro would escape them literally)', () => {
    for (const [, list] of entries)
      for (const p of list) expect(p.alt, p.file).not.toMatch(/&[a-z]+;|&#\d+;|&#x[0-9a-f]+;/i);
  });
  it('total count matches img tags in ev-* groups of the old gallery (pinned fixture)', () => {
    const n = old.galleryPhotoCount;
    // The fixture pins the old site; the RiverCourt concert (8 photos) and any later addition came after it.
    // A gallery Leonardo has changed since counts as it did then: add its old number of photos here.
    const changed: Record<string, number> = {
      'ev-celebration-villa-of-deer-creek-concert-december-3-2022': 3,
      'ev-grand-villa-of-boynton-beach-performance-november-25-2022': 2,
      'ev-cleveland-clinic-weston-hospital-concert-november-21-2023': 3,
      'ev-morselife-home-thanksgiving-double-concert-november-26-2025': 15, // now two concerts, 4 and 11
      'ev-sunscape-boca-raton-concert-september-21-2026': 0,
      'ev-ann-storck-center-partnership-christmas-concert-december-8-2026': 0,
    };
    const before = new Set(record.map((e) => e.id));
    const total = entries.filter(([id]) => before.has(id) && id !== 'ev-rivercourt-residences-concert-november-1-2026').reduce((s, [id, l]) => s + (changed[id] ?? l.length), 0);
    expect(total).toBe(n);
    expect(n).toBeGreaterThan(0);
  });
});

describe('photo() resolves every photo the site uses (M12: the glob is narrowed to these)', () => {
  const sources = readdirSync(join(root, 'src'), { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.(astro|ts)$/.test(f))
    .map((f) => readFileSync(join(root, 'src', f), 'utf8'));
  const named = [...new Set(sources.flatMap((src) => [...src.matchAll(/\bphoto\('([^']+)'\)/g)].map((m) => m[1])))];

  it('finds the named photos in the source', () => {
    expect(named.length).toBeGreaterThanOrEqual(3);
  });
  it('resolves every named photo', () => {
    for (const p of named) expect(() => photo(p), p).not.toThrow();
  });
  it('resolves every team photo', () => {
    for (const person of people) expect(() => photo(person.photo.replace(/^\/photos\//, '')), person.id).not.toThrow();
  });
  it('resolves every manifest photo', () => {
    for (const [id, list] of entries) expect(eventPhotos(id).length, id).toBe(list.length);
  });
  it('does not load photos nothing uses', () => {
    expect(() => photo('home/who-we-are-4.jpg')).toThrow();
    expect(() => photo('home/rivercourt-8736.jpg')).toThrow();
    expect(() => photo('events/community-01.jpg')).toThrow();
    expect(() => photo('partners/ann-storck-center-logo.png')).toThrow();
  });
});

describe('the hero’s photos (Leonardo, 2026-12-22)', () => {
  it('is eight photos, opening on the handshake, residents and performances by turns', () => {
    expect(heroPhotos.length).toBe(8);
    expect(heroPhotos[0].alt).toMatch(/shakes hands/);
    expect(heroPhotos.map((p) => p.shows)).toEqual(heroPhotos.map((_, i) => (i % 2 ? 'performance' : 'residents')));
  });
  it('names a confirmed concert for each photo, or the place and day of one not in the Archive yet', () => {
    for (const p of heroPhotos) {
      if (p.file.startsWith('gallery/')) expect((manifest as Record<string, { file: string }[]>)[p.event!]?.map((x) => x.file), p.event).toContain(p.file);
      else expect(p.file).toMatch(/^home\//);
      if (p.event) expect(events.find((e) => e.id === p.event)?.status, p.event).toBe('confirmed');
      else {
        expect(venues.some((v) => v.id === p.venue), p.file).toBe(true);
        expect(p.date, p.file).toMatch(/^20\d\d-\d\d-\d\d$/);
        // Once that concert is in events.ts the photo should name it instead.
        expect(events.some((e) => e.venueId === p.venue && e.date === p.date), `${p.file}: use the event`).toBe(false);
      }
      expect(() => photo(p.file)).not.toThrow();
    }
  });
  it('repeats no photo, and says what each one shows', () => {
    expect(new Set(heroPhotos.map((p) => p.file)).size).toBe(heroPhotos.length);
    expect(new Set(heroPhotos.map((p) => p.alt)).size).toBe(heroPhotos.length);
    for (const p of heroPhotos) expect(p.alt.length, p.file).toBeGreaterThan(30);
  });
});

function fixture() {
  document.body.innerHTML = `
    <header class="site-header"><a href="#">x</a></header>
    <main>
      <button class="photo-thumb" id="a1" data-group="g1" data-full="/a1.webp" data-caption="A1"><img alt="A1"></button>
      <button class="photo-thumb" id="a2" data-group="g1" data-full="/a2.webp" data-caption="A2"><img alt="A2"></button>
      <button class="photo-thumb" id="b1" data-group="g2" data-full="/b1.webp" data-caption="B1"><img alt="B1"></button>
    </main>
    <footer class="site-footer"></footer>
    <div id="lightbox" role="dialog" aria-modal="true" hidden>
      <button id="lightboxClose"></button>
      <button id="lightboxPrev"></button>
      <button id="lightboxNext"></button>
      <img id="lightboxImage" alt="" src="">
      <p id="lightboxCaption"></p>
    </div>`;
}
const key = (k: string) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

describe('initLightbox', () => {
  beforeEach(() => { fixture(); initLightbox(document); });

  it('opens, Esc closes, focus returns to opener', () => {
    const btn = document.getElementById('a1') as HTMLButtonElement;
    btn.focus();
    btn.click();
    const box = document.getElementById('lightbox')!;
    expect(box.hidden).toBe(false);
    expect(document.activeElement?.id).toBe('lightboxClose');
    expect((document.querySelector('main') as any).inert).toBe(true);
    key('Escape');
    expect(box.hidden).toBe(true);
    expect(document.activeElement).toBe(btn);
    expect((document.querySelector('main') as any).inert).toBe(false);
  });

  it('arrows navigate within the group and wrap', () => {
    (document.getElementById('a1') as HTMLElement).click();
    const img = document.getElementById('lightboxImage') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('/a1.webp');
    key('ArrowRight');
    expect(img.getAttribute('src')).toBe('/a2.webp');
    key('ArrowRight');
    expect(img.getAttribute('src')).toBe('/a1.webp');
    key('ArrowLeft');
    expect(img.getAttribute('src')).toBe('/a2.webp');
    expect(document.getElementById('lightboxPrev')!.hidden).toBe(false);
  });

  it('hides arrows for single-photo groups using the hidden attribute', () => {
    (document.getElementById('b1') as HTMLElement).click();
    expect(document.getElementById('lightboxPrev')!.hidden).toBe(true);
    expect(document.getElementById('lightboxNext')!.hidden).toBe(true);
    expect(document.getElementById('lightboxPrev')!.getAttribute('style')).toBeNull();
  });

  it('traps Tab focus inside the dialog', () => {
    (document.getElementById('a1') as HTMLElement).click();
    const close = document.getElementById('lightboxClose')!;
    const next = document.getElementById('lightboxNext')!;
    next.focus();
    const ev = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    document.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(close);
  });

  it('separates groups that share a caption but differ in data-group', () => {
    document.body.innerHTML = `
      <main>
        <button class="photo-thumb" id="x1" data-group="e1" data-full="/x1.webp" data-caption="Same"></button>
        <button class="photo-thumb" id="x2" data-group="e1" data-full="/x2.webp" data-caption="Same"></button>
        <button class="photo-thumb" id="y1" data-group="e2" data-full="/y1.webp" data-caption="Same"></button>
      </main>
      <div id="lightbox" hidden>
        <button id="lightboxClose"></button><button id="lightboxPrev"></button><button id="lightboxNext"></button>
        <img id="lightboxImage" alt="" src=""><p id="lightboxCaption"></p>
      </div>`;
    initLightbox(document);
    (document.getElementById('y1') as HTMLElement).click();
    expect(document.getElementById('lightboxPrev')!.hidden).toBe(true);
    expect(document.getElementById('lightboxNext')!.hidden).toBe(true);
    key('Escape');
    (document.getElementById('x1') as HTMLElement).click();
    expect(document.getElementById('lightboxPrev')!.hidden).toBe(false);
    key('ArrowRight');
    expect(document.getElementById('lightboxImage')!.getAttribute('src')).toBe('/x2.webp');
    key('ArrowRight');
    expect(document.getElementById('lightboxImage')!.getAttribute('src')).toBe('/x1.webp');
  });
});

describe('the lightbox photo grows out of its thumbnail', () => {
  const rect = (x: number, y: number, w: number, h: number) =>
    ({ x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h }) as DOMRect;

  it('lies exactly over a thumbnail that shows the middle of a taller photo', () => {
    // A 600x800 photo at (400, 50), over a 200x150 thumbnail at (20, 500).
    const { transform, clipPath } = overThumb(rect(400, 50, 600, 800), rect(20, 500, 200, 150));
    const [dx, dy, scale] = transform.match(/-?[\d.]+/g)!.map(Number);
    expect(scale).toBeCloseTo(200 / 600);
    expect(400 + 300 + dx).toBeCloseTo(20 + 100);
    expect(50 + 400 + dy).toBeCloseTo(500 + 75);
    const [y, x] = clipPath.match(/[\d.]+/g)!.map(Number);
    expect(x).toBeCloseTo(0);
    expect((800 - 2 * y) * scale).toBeCloseTo(150);
  });

  describe('in flight', () => {
    type Flight = { el: Element; frames: Keyframe[]; onfinish: (() => void) | null; cancel: () => void };
    let flights: Flight[] = [];
    const land = () => flights.splice(0).forEach((f) => f.onfinish?.());
    const setup = (reduce = false) => {
      fixture();
      const a1 = document.getElementById('a1')!;
      a1.innerHTML = '<img alt="">';
      a1.querySelector('img')!.getBoundingClientRect = () => rect(20, 100, 200, 150);
      document.getElementById('lightboxImage')!.getBoundingClientRect = () => rect(100, 50, 600, 800);
      window.matchMedia = ((q: string) => ({ matches: reduce && q.includes('reduce') })) as typeof window.matchMedia;
      flights = [];
      (Element.prototype as unknown as { animate: unknown }).animate = function (this: Element, frames: Keyframe[]) {
        const f: Flight = { el: this, frames, onfinish: null, cancel() {} };
        flights.push(f);
        return f;
      };
      initLightbox(document);
      return { a1, thumb: a1.querySelector('img')!, box: document.getElementById('lightbox')!, photo: document.getElementById('lightboxImage')! };
    };
    afterEach(() => {
      delete (Element.prototype as unknown as { animate?: unknown }).animate;
    });

    it('starts from the thumbnail, whose place stays empty until it lands', () => {
      const { a1, thumb, box, photo } = setup();
      a1.click();
      expect(box.hidden).toBe(false);
      const flight = flights.find((f) => f.el === photo)!;
      expect(flight.frames[0].transform).toContain('scale(0.33');
      expect(flight.frames[1].transform).toBe('none');
      expect(thumb.style.visibility).toBe('hidden');
      land();
      expect(thumb.style.visibility).toBe('');
    });

    it('gives the page back at once on closing, and hides when the photo has landed', () => {
      const { a1, thumb, box, photo } = setup();
      a1.focus();
      a1.click();
      land();
      key('Escape');
      expect(document.activeElement).toBe(a1);
      expect((document.querySelector('main') as HTMLElement).inert).toBe(false);
      expect(box.hidden).toBe(false);
      expect(box.inert).toBe(true);
      expect(flights.find((f) => f.el === photo)!.frames[1].transform).toContain('scale(0.33');
      land();
      expect(box.hidden).toBe(true);
      expect(thumb.style.visibility).toBe('');
    });

    it('can be opened again while the last photo is still on its way back', () => {
      const { a1, thumb, box } = setup();
      a1.click();
      key('Escape');
      a1.click();
      expect(box.hidden).toBe(false);
      expect(box.inert).toBe(false);
      land();
      expect(box.hidden).toBe(false);
      expect(thumb.style.visibility).toBe('');
    });

    it('opens and closes at once with reduced motion', () => {
      const { a1, box } = setup(true);
      a1.click();
      expect(box.hidden).toBe(false);
      key('Escape');
      expect(box.hidden).toBe(true);
      expect(flights.length).toBe(0);
    });
  });
});
