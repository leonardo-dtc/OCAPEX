import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { events } from '../../src/data/events';
import { PAGES } from '../../src/data/site';
import { upcoming } from '../../src/lib/archive';
import { siteToday } from '../../src/lib/dates';
import { DIST, listHtml, loadPage } from './helpers';

const STUBS: Record<string, string> = {
  'our-mission.html': '/our-story.html',
  'events.html': '/archive.html',
  'gallery.html': '/archive.html',
  'mentorship.html': '/programs.html#mentorship',
};
const isStub = (f: string) => !!loadPage(f).querySelector('meta[http-equiv="refresh"]');
const all = listHtml();
const sitePages = all.filter((f) => !isStub(f));

describe('redirect stubs', () => {
  it.each(Object.entries(STUBS))('%s forwards to %s', (file, to) => {
    expect(all).toContain(file);
    const doc = loadPage(file);
    expect(doc.documentElement.getAttribute('lang')).toBe('en');
    expect(doc.title).toMatch(/^Moved: /);
    expect(doc.querySelector('meta[http-equiv="refresh"]')?.getAttribute('content')).toBe(`0;url=${to}`);
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`https://ocapex.com${to.split('#')[0]}`);
    expect(doc.querySelector('meta[name="robots"]')).toBeNull();
    expect(doc.querySelector('script[src="/redirect.js"]')?.getAttribute('data-to')).toBe(to);
    expect(doc.querySelector(`a[href="${to}"]`)).not.toBeNull();
  });

  it.each(Object.keys(STUBS))('%s loads redirect.js before the meta refresh, so the hash is kept', (file) => {
    const kids = [...loadPage(file).head.children];
    const script = kids.findIndex((e) => e.matches('script[src="/redirect.js"]'));
    const meta = kids.findIndex((e) => e.matches('meta[http-equiv="refresh"]'));
    expect(script).toBeGreaterThan(-1);
    expect(meta).toBeGreaterThan(-1);
    expect(script).toBeLessThan(meta);
  });

  it('our-mission maps #partnerships to the impact partners section', () => {
    const map = JSON.parse(loadPage('our-mission.html').querySelector('script[src="/redirect.js"]')!.getAttribute('data-hash-map')!);
    expect(map).toEqual({ '#partnerships': '/impact.html#partners' });
  });

  it('mentorship maps #first-session to that session in the Archive (M17)', () => {
    const map = JSON.parse(loadPage('mentorship.html').querySelector('script[src="/redirect.js"]')!.getAttribute('data-hash-map')!);
    expect(map).toEqual({ '#first-session': '/archive.html#ev-music-mentorship-first-session-august-22-2026' });
    expect(loadPage('archive.html').getElementById('ev-music-mentorship-first-session-august-22-2026')).not.toBeNull();
  });

  it('our-mission links to both the story page and the partners section', () => {
    const hrefs = [...loadPage('our-mission.html').querySelectorAll('body a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/our-story.html');
    expect(hrefs).toContain('/impact.html#partners');
  });

  it('is not a site page (no stub in the sitemap)', () => {
    expect(sitePages).not.toContain('gallery.html');
  });
});

describe('sitemap', () => {
  it('lists exactly PAGES, no stubs, no 404', () => {
    const xml = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
    const doc = new JSDOM(xml, { contentType: 'text/xml' }).window.document;
    const locs = [...doc.querySelectorAll('url > loc')].map((l) => l.textContent);
    expect(locs.sort()).toEqual(PAGES.map((p) => `https://ocapex.com${p}`).sort());
  });

  it('robots.txt points at it', () => {
    expect(readFileSync(join(DIST, 'robots.txt'), 'utf8')).toContain('Sitemap: https://ocapex.com/sitemap.xml');
  });
});

describe('page metadata', () => {
  it('every site page has a unique title', () => {
    const titles = sitePages.map((f) => loadPage(f).title);
    expect(titles.every(Boolean)).toBe(true);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('every tab reads "Name | OCAPEX", the homepage too, which keeps its own heading when shared', () => {
    for (const f of sitePages) expect(loadPage(f).title, f).toMatch(/^[^|]+ \| OCAPEX$/);
    const home = loadPage('index.html');
    expect(home.title).toBe('Home | OCAPEX');
    expect(home.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe('OCAPEX | The Sound of Giving');
  });

  // Spec section 9: titles and descriptions drop "South Florida" as the organization's whole scope.
  it.each(sitePages)('%s names South Florida in its title or description only beside Massachusetts', (file) => {
    const doc = loadPage(file);
    for (const s of [doc.title, doc.querySelector('meta[name="description"]')?.getAttribute('content') ?? '']) {
      if (s.includes('South Florida')) expect(s, s).toContain('Massachusetts');
    }
  });

  it.each(sitePages)('%s has description, canonical and a resolving og:image', (file) => {
    const doc = loadPage(file);
    expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')?.length).toBeGreaterThan(20);
    expect(doc.querySelector('link[rel="canonical"]')).not.toBeNull();
    const og = doc.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? '';
    expect(og).toMatch(/^https:\/\/ocapex\.com\/.+\.jpg$/);
    expect(existsSync(join(DIST, new URL(og).pathname))).toBe(true);
    expect(og).not.toContain('og-default');
  });
});

describe('canonical URLs (I3)', () => {
  const canonical = (f: string) => loadPage(f).querySelector('link[rel="canonical"]')?.getAttribute('href');
  const ogUrl = (f: string) => loadPage(f).querySelector('meta[property="og:url"]')?.getAttribute('content');

  it('the homepage canonical and og:url are the site root, as in the sitemap', () => {
    expect(canonical('index.html')).toBe('https://ocapex.com/');
    expect(ogUrl('index.html')).toBe('https://ocapex.com/');
  });

  it('every page in the sitemap has its sitemap URL as canonical and og:url', () => {
    const fileOf = (p: string) => (p === '/' ? 'index.html' : p.slice(1));
    for (const p of PAGES) {
      expect(canonical(fileOf(p)), p).toBe(`https://ocapex.com${p}`);
      expect(ogUrl(fileOf(p)), p).toBe(`https://ocapex.com${p}`);
    }
  });
});

describe('JSON-LD', () => {
  const blocks = (f: string) =>
    [...loadPage(f).querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent!));

  it('index.html describes the NGO', () => {
    const ngo = blocks('index.html').find((b) => b['@type'] === 'NGO');
    expect(ngo).toBeTruthy();
    expect(ngo.name).toBe('OCAPEX');
  });

  it('index.html has an Event entry for each confirmed upcoming event, and none for a planned one', () => {
    const confirmed = upcoming(events, siteToday()).filter((e) => e.status === 'confirmed');
    expect(blocks('index.html').filter((b) => b['@type'] === 'Event').map((b) => b.name).sort()).toEqual(confirmed.map((e) => e.title).sort());
  });
});

describe('404', () => {
  it('exists, links home, and is not in the sitemap', () => {
    expect(existsSync(join(DIST, '404.html'))).toBe(true);
    expect(loadPage('404.html').querySelector('main a[href="/"]')).not.toBeNull();
  });

  it('asks search engines not to index it (I3)', () => {
    expect(loadPage('404.html').querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex');
  });

  it('is the only site page marked noindex', () => {
    const noindex = sitePages.filter((f) => loadPage(f).querySelector('meta[name="robots"][content*="noindex"]'));
    expect(noindex).toEqual(['404.html']);
  });
});
