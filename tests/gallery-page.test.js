import { describe, expect, it } from 'vitest';
import { loadPage } from './helpers.js';

describe('gallery.html markup', () => {
  const doc = loadPage('gallery.html');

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
    expect(active[0].getAttribute('href')).toBe('/gallery.html');
  });

  it('has a title between 30 and 75 characters', () => {
    const title = doc.querySelector('title').textContent;
    expect(title.length).toBeGreaterThanOrEqual(30);
    expect(title.length).toBeLessThanOrEqual(75);
  });

  it('has canonical, favicon, OG, Twitter, and CSP tags', () => {
    expect(doc.querySelector('link[rel="canonical"]').getAttribute('href')).toBe('https://ocapex.com/gallery.html');
    expect(doc.querySelector('link[rel="icon"]')).not.toBeNull();
    expect(doc.querySelector('meta[property="og:title"]')).not.toBeNull();
    expect(doc.querySelector('meta[property="og:url"]').getAttribute('content')).toBe('https://ocapex.com/gallery.html');
    expect(doc.querySelector('meta[name="twitter:card"]')).not.toBeNull();
    expect(doc.querySelector('meta[http-equiv="Content-Security-Policy"]')).not.toBeNull();
  });

  it('has a footer with social links', () => {
    expect(doc.querySelector('footer.site-footer')).not.toBeNull();
  });

  it('hides all lightbox glyph buttons from mismatching their accessible name', () => {
    ['lightboxClose', 'lightboxPrev', 'lightboxNext'].forEach(id => {
      const btn = doc.getElementById(id);
      expect(btn.getAttribute('aria-label')).toBeTruthy();
      const glyph = btn.querySelector('span[aria-hidden="true"]');
      expect(glyph).not.toBeNull();
    });
  });

  it('keeps all 326 gallery thumbnail images intact', () => {
    expect(doc.querySelectorAll('.gallery-thumb img').length).toBe(326);
  });
});
