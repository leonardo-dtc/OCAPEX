import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';

const PAGES = [
  'https://ocapex.com/',
  'https://ocapex.com/our-mission.html',
  'https://ocapex.com/the-team.html',
  'https://ocapex.com/events.html',
  'https://ocapex.com/mentorship.html',
  'https://ocapex.com/gallery.html',
  'https://ocapex.com/contact.html',
  'https://ocapex.com/privacy.html'
];

describe('sitemap.xml', () => {
  it('lists every page on the site with an absolute https://ocapex.com URL', () => {
    const xml = readFileSync(resolve(process.cwd(), 'public/sitemap.xml'), 'utf-8');
    const doc = new JSDOM(xml, { contentType: 'text/xml' }).window.document;
    const locs = Array.from(doc.querySelectorAll('url > loc')).map(el => el.textContent);
    expect(locs.sort()).toEqual([...PAGES].sort());
  });
});

describe('robots.txt', () => {
  it('allows crawling and points at the sitemap', () => {
    const txt = readFileSync(resolve(process.cwd(), 'public/robots.txt'), 'utf-8');
    expect(txt).toMatch(/User-agent:\s*\*/i);
    expect(txt).toMatch(/Allow:\s*\//i);
    expect(txt).toContain('Sitemap: https://ocapex.com/sitemap.xml');
  });
});
