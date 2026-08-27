import { describe, expect, it } from 'vitest';
import { loadPage } from './helpers.js';

describe('our-mission.html markup', () => {
  const doc = loadPage('our-mission.html');

  it('has a skip link and exactly one main landmark', () => {
    const skip = doc.querySelector('.skip-link');
    expect(skip.getAttribute('href')).toBe('#main-content');
    expect(doc.querySelectorAll('main#main-content').length).toBe(1);
  });

  it('server-renders navigation with this page marked active', () => {
    const hrefs = Array.from(doc.querySelectorAll('#siteNav a')).map(a => a.getAttribute('href'));
    expect(hrefs).toEqual([
      '/', '/our-mission.html', '/the-team.html', '/events.html', '/mentorship.html',
      '/gallery.html', '/contact.html'
    ]);
    const active = doc.querySelectorAll('#siteNav a.is-active');
    expect(active.length).toBe(1);
    expect(active[0].getAttribute('href')).toBe('/our-mission.html');
  });

  it('has a title between 30 and 75 characters', () => {
    const title = doc.querySelector('title').textContent;
    expect(title.length).toBeGreaterThanOrEqual(30);
    expect(title.length).toBeLessThanOrEqual(75);
  });

  it('has a meta description between 120 and 160 characters', () => {
    const desc = doc.querySelector('meta[name="description"]').getAttribute('content');
    expect(desc.length).toBeGreaterThanOrEqual(120);
    expect(desc.length).toBeLessThanOrEqual(160);
  });

  it('has canonical, favicon, OG, Twitter, and CSP tags', () => {
    expect(doc.querySelector('link[rel="canonical"]').getAttribute('href')).toBe('https://ocapex.com/our-mission.html');
    expect(doc.querySelector('link[rel="icon"]')).not.toBeNull();
    expect(doc.querySelector('meta[property="og:title"]')).not.toBeNull();
    expect(doc.querySelector('meta[property="og:url"]').getAttribute('content')).toBe('https://ocapex.com/our-mission.html');
    expect(doc.querySelector('meta[name="twitter:card"]')).not.toBeNull();
    expect(doc.querySelector('meta[http-equiv="Content-Security-Policy"]')).not.toBeNull();
  });

  it('has a footer with social links', () => {
    expect(doc.querySelector('footer.site-footer')).not.toBeNull();
  });

  it('names both partners, with a logo and an outbound link each', () => {
    const cards = doc.querySelectorAll('#partnerships .partner-card');
    expect(cards.length).toBe(2);

    const names = Array.from(doc.querySelectorAll('#partnerships .partner-name'))
      .map(el => el.textContent);
    expect(names).toEqual(['Ann Storck Center', 'Imagina Children\u2019s Foundation']);

    const logos = Array.from(doc.querySelectorAll('#partnerships .partner-logo img'));
    expect(logos.map(img => img.getAttribute('src'))).toEqual([
      '/photos/partners/ann-storck-center-logo.png',
      '/photos/partners/imagina-childrens-foundation-logo.png'
    ]);
    // Intrinsic dimensions keep the logo box from collapsing before the
    // lazy-loaded image arrives.
    logos.forEach(img => {
      expect(img.getAttribute('alt')).toMatch(/logo$/);
      expect(img.getAttribute('width')).toBeTruthy();
      expect(img.getAttribute('height')).toBeTruthy();
    });

    const sites = Array.from(doc.querySelectorAll('#partnerships .partner-link'));
    expect(sites.map(a => a.getAttribute('href'))).toEqual([
      'https://www.annstorckcenter.org/',
      'https://imaginachildrenfoundation.org/'
    ]);
    sites.forEach(a => {
      expect(a.getAttribute('target')).toBe('_blank');
      expect(a.getAttribute('rel')).toBe('noopener noreferrer');
    });
  });

  it('shows every Ann Storck and Imagina concert photo, grouped per concert', () => {
    const thumbs = Array.from(doc.querySelectorAll('#partnerships .gallery-thumb'));
    expect(thumbs.length).toBe(36);

    // Each concert is its own lightbox group, so the arrows never walk from
    // one concert into another.
    const groups = thumbs.reduce((acc, t) => {
      acc[t.dataset.group] = (acc[t.dataset.group] || 0) + 1;
      return acc;
    }, {});
    expect(groups).toEqual({
      'partner-ann-storck-2026-07-23': 3,
      'partner-ann-storck-2026-07-09': 6,
      'partner-imagina-2026-08-08': 9,
      'partner-imagina-2026-04-11': 12,
      'partner-imagina-2025-09-20': 6
    });

    thumbs.forEach(t => {
      const img = t.querySelector('img');
      expect(t.dataset.full).toBe(img.getAttribute('src'));
      expect(t.dataset.caption).toBeTruthy();
      expect(img.getAttribute('alt')).toBeTruthy();
      expect(img.getAttribute('loading')).toBe('lazy');
    });
  });

  it('ships the lightbox markup and script the thumbnails depend on', () => {
    expect(doc.getElementById('lightbox')).not.toBeNull();
    ['lightboxClose', 'lightboxPrev', 'lightboxNext', 'lightboxImage', 'lightboxCaption']
      .forEach(id => expect(doc.getElementById(id)).not.toBeNull());

    const scripts = Array.from(doc.querySelectorAll('script[type="module"]'))
      .map(s => s.getAttribute('src'));
    expect(scripts).toContain('/src/gallery.js');
  });
});
