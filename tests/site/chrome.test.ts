import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { decisions } from '../../src/data/decisions';
import { chapters } from '../../src/data/chapters';
import { LEGAL_NAME, NAV } from '../../src/data/site';
import { DIST, listHtml, loadPage } from './helpers';

const pages = listHtml().filter((f) => !loadPage(f).querySelector('meta[http-equiv="refresh"]'));

describe('built pages exist', () => {
  it('includes index.html', () => {
    expect(pages).toContain('index.html');
  });
});

describe.each(pages)('chrome: %s', (file) => {
  const doc = loadPage(file);

  it('has exactly one h1', () => {
    expect(doc.querySelectorAll('h1').length).toBe(1);
  });

  it('gives the legal name, so the nonprofit can be found on IRS records', () => {
    expect(LEGAL_NAME).toBe('Orange Chamber Apex Inc.');
    expect(doc.querySelector('footer')?.textContent).toContain(LEGAL_NAME);
  });

  it('opens on a first section made to fit the window under the header', () => {
    const first = doc.querySelector('main > section');
    expect(first?.matches('.screen, .hero'), first?.className).toBe(true);
  });

  it.runIf(!decisions.donation.open)('asks for no gift and links to no Donate page until giving opens', () => {
    expect(doc.querySelectorAll('a[href*="donate"], #give-btn, .scan, svg.qr').length).toBe(0);
    expect(doc.body.textContent ?? '').not.toMatch(/\bdonat|scan to give|give to ocapex/i);
  });

  it('has a CSP meta', () => {
    expect(doc.querySelector('meta[http-equiv="content-security-policy"]')).not.toBeNull();
  });

  it('never shows a $10,000 or 10,000+ figure', () => {
    expect(doc.body.textContent ?? '').not.toMatch(/\$?10,000\+?/);
  });

  it('has a skip link to #main-content, and the target exists', () => {
    expect(doc.querySelector('a.skip-link[href="#main-content"]')).not.toBeNull();
    expect(doc.getElementById('main-content')).not.toBeNull();
  });

  it('header nav lists the NAV labels in order', () => {
    const texts = [...doc.querySelectorAll('header.site-header nav a')].map((a) => a.textContent?.trim());
    expect(texts).toEqual(NAV.map((n) => n.label));
  });

  it('Home comes first in the menu and opens the landing page, as the logo does', () => {
    const first = doc.querySelector('header.site-header nav a');
    expect([first?.textContent?.trim(), first?.getAttribute('href')]).toEqual(['Home', '/']);
    expect(doc.querySelector('header.site-header a.brand')?.getAttribute('href')).toBe('/');
  });

  it('header links Join and Host a visit, and Donate while giving is open', () => {
    const links = [...doc.querySelectorAll('header.site-header a')];
    const href = (t: string) => links.find((a) => a.textContent?.trim() === t)?.getAttribute('href');
    expect(href('Donate')).toBe(decisions.donation.open ? '/donate.html' : undefined);
    expect(href('Join')).toBe('/join.html');
    expect(href('Host a visit')).toBe('/host-a-visit.html');
  });

  it.runIf(decisions.donation.open)('header puts Donate after the nav and before Join and Host a visit, Donate as a text link', () => {
    const header = doc.querySelector('header.site-header')!;
    const nav = header.querySelector('nav')!;
    const donate = header.querySelector('a[href="/donate.html"]')!;
    const join = header.querySelector('a.join')!;
    const host = header.querySelector('a[href="/host-a-visit.html"]')!;
    expect(nav.compareDocumentPosition(donate) & 4).toBeTruthy();
    expect(donate.compareDocumentPosition(join) & 4).toBeTruthy();
    expect(join.compareDocumentPosition(host) & 4).toBeTruthy();
    expect(donate.closest('nav')).toBeNull();
    expect(donate.classList.contains('btn')).toBe(false);
    expect(join.classList.contains('btn--outline')).toBe(true);
    expect(host.classList.contains('btn--primary')).toBe(true);
  });

  it('header has the logo’s orange note beside the name', () => {
    const brand = doc.querySelector('header.site-header a.brand')!;
    expect(brand.getAttribute('href')).toBe('/');
    expect(brand.textContent?.trim()).toBe('OCAPEX');
    const mark = brand.querySelector('svg[aria-hidden="true"]');
    expect(mark?.querySelector('ellipse')?.getAttribute('fill')).toBe('#DF7E2B');
    expect(mark?.querySelectorAll('path').length).toBe(3); // the orange's shine, the stem, the leaf
    expect(brand.querySelector('.dot')).toBeNull();
    // The round logo's circle, drawn around the note on hover.
    expect(mark?.querySelectorAll('circle.note__ring').length).toBe(1);
    // Centered on the note, top to bottom (the note's box is the drawing's).
    const [, y, , h] = mark!.getAttribute('viewBox')!.split(' ').map(Number);
    expect(Math.abs(Number(mark!.querySelector('circle.note__ring')!.getAttribute('cy')) - (y + h / 2))).toBeLessThan(2);
    // The name is drawn, so that liquid can fill it, and written for screen readers.
    expect(brand.querySelector('svg.word')?.getAttribute('aria-hidden')).toBe('true');
    expect(brand.querySelector('.sr-only')?.textContent).toBe('OCAPEX');
  });

  it('footer has the whole logo, named for screen readers', () => {
    const logo = doc.querySelector('footer.site-footer img[src="/logo.svg"]');
    expect(logo?.getAttribute('alt')).toMatch(/OCAPEX logo/);
    expect(existsSync(join(DIST, 'logo.svg'))).toBe(true);
  });

  it('has the logo as its icon in a browser tab and on a phone’s home screen', () => {
    const icons = [...doc.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')].map((l) => l.getAttribute('href')!);
    expect(icons).toEqual(['/favicon-96.png', '/favicon.svg', '/apple-touch-icon.png']);
    for (const i of icons) expect(existsSync(join(DIST, i)), i).toBe(true);
  });

  it('the tab icon is the note in the logo’s circle', () => {
    const svg = readFileSync(join(DIST, 'favicon.svg'), 'utf8');
    expect(svg).toMatch(/<circle cx="500" cy="500" r="470"[^>]*stroke="#E3A23C"/);
    expect(svg).toContain('#DF7E2B');
  });

  it('header has Join links to /join.html, none inside nav', () => {
    const joins = [...doc.querySelectorAll('header.site-header a')].filter((a) => a.textContent?.trim() === 'Join');
    expect(joins.length).toBeGreaterThanOrEqual(1);
    expect(joins.length).toBeLessThanOrEqual(2);
    for (const a of joins) {
      expect(a.getAttribute('href')).toBe('/join.html');
      expect(a.closest('nav')).toBeNull();
    }
  });

  it('nav toggle precedes the menu panel in document order', () => {
    const toggle = doc.querySelector('header.site-header #navToggle');
    const menu = doc.querySelector('header.site-header #siteNav');
    expect(toggle).not.toBeNull();
    expect(menu).not.toBeNull();
    expect(toggle!.compareDocumentPosition(menu!) & 4).toBeTruthy(); // DOCUMENT_POSITION_FOLLOWING
  });

  it('footer has the sms link', () => {
    expect(doc.querySelector('footer.site-footer a[href^="sms:+17867866003"]')).not.toBeNull();
  });

  it('footer is the ink band', () => {
    expect(doc.querySelector('footer.site-footer')?.classList.contains('on-ink')).toBe(true);
  });

  it('footer nav lists the NAV labels, then Donate while giving is open', () => {
    const texts = [...doc.querySelectorAll('footer.site-footer nav a')].map((a) => a.textContent?.trim());
    expect(texts.slice(0, NAV.length + 1)).toEqual([...NAV.map((n) => n.label), decisions.donation.open ? 'Donate' : 'Contact']);
  });

  it('footer names both chapters, built from the chapters data', () => {
    const line = chapters.map((c) => `${c.name}, since ${c.since}.`).join(' ');
    expect(line).toBe('South Florida, since 2022. Groton, Massachusetts, since 2026.');
    const texts = [...doc.querySelectorAll('footer.site-footer p')].map((p) => p.textContent?.replace(/\s+/g, ' ').trim());
    expect(texts).toContain(line);
  });

  it('renders the overlay slot after the footer, outside main', () => {
    expect(doc.querySelector('main footer')).toBeNull();
  });

  it('has no style attributes', () => {
    expect(doc.querySelectorAll('[style]').length).toBe(0);
  });
});
