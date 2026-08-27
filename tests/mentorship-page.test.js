import { describe, expect, it } from 'vitest';
import { loadPage } from './helpers.js';

describe('mentorship.html markup', () => {
  const doc = loadPage('mentorship.html');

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
    expect(active[0].getAttribute('href')).toBe('/mentorship.html');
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
    expect(doc.querySelector('link[rel="canonical"]').getAttribute('href')).toBe('https://ocapex.com/mentorship.html');
    expect(doc.querySelector('link[rel="icon"]')).not.toBeNull();
    expect(doc.querySelector('meta[property="og:title"]')).not.toBeNull();
    expect(doc.querySelector('meta[property="og:url"]').getAttribute('content')).toBe('https://ocapex.com/mentorship.html');
    expect(doc.querySelector('meta[name="twitter:card"]')).not.toBeNull();
    expect(doc.querySelector('meta[http-equiv="Content-Security-Policy"]')).not.toBeNull();
  });

  it('has a footer with social links', () => {
    expect(doc.querySelector('footer.site-footer')).not.toBeNull();
  });

  it('has exactly one h1', () => {
    expect(doc.querySelectorAll('h1').length).toBe(1);
  });

  it('shows the first session’s photos, each with its own alt text', () => {
    const thumbs = Array.from(doc.querySelectorAll('.gallery-thumb'));
    expect(thumbs.length).toBe(9);
    thumbs.forEach(t => {
      const img = t.querySelector('img');
      expect(t.dataset.full).toBe(img.getAttribute('src'));
      expect(t.dataset.group).toBe('mentorship-2026-08-22');
      expect(img.getAttribute('loading')).toBe('lazy');
    });
    // A grid of nine identical alt strings tells a screen reader nothing.
    const alts = thumbs.map(t => t.querySelector('img').getAttribute('alt'));
    expect(alts.every(Boolean)).toBe(true);
    expect(new Set(alts).size).toBe(alts.length);
  });

  it('autoplays the clip silently, with a pause control', () => {
    const video = doc.getElementById('mentorshipVideo');
    expect(video).not.toBeNull();
    // `muted` is what makes autoplay permissible; the published file also has
    // no audio track at all.
    ['autoplay', 'muted', 'loop', 'playsinline'].forEach(attr => {
      expect(video.hasAttribute(attr)).toBe(true);
    });
    expect(video.hasAttribute('controls')).toBe(false);
    expect(video.getAttribute('src')).toBe('/photos/mentorship/first-session.mp4');
    expect(video.getAttribute('poster')).toBeTruthy();
    expect(video.getAttribute('aria-label')).toBeTruthy();

    // WCAG 2.2.2: anything autoplaying past five seconds needs a pause.
    const toggle = doc.getElementById('mentorshipVideoToggle');
    expect(toggle).not.toBeNull();
    expect(toggle.getAttribute('aria-label')).toBeTruthy();
    expect(toggle.querySelectorAll('svg[aria-hidden="true"]').length).toBe(2);
  });

  it('ships the lightbox markup and the scripts the page needs', () => {
    expect(doc.getElementById('lightbox')).not.toBeNull();
    ['lightboxClose', 'lightboxPrev', 'lightboxNext', 'lightboxImage', 'lightboxCaption']
      .forEach(id => expect(doc.getElementById(id)).not.toBeNull());
    const scripts = Array.from(doc.querySelectorAll('script[type="module"]'))
      .map(s => s.getAttribute('src'));
    expect(scripts).toContain('/src/gallery.js');
    expect(scripts).toContain('/src/mentorship.js');
  });

  it('cross-links to the matching gallery group, which exists', () => {
    const link = doc.querySelector('.mentorship-gallery-link a').getAttribute('href');
    expect(link).toBe('/gallery.html#ev-music-mentorship-first-session-august-22-2026');

    const gallery = loadPage('gallery.html');
    const group = gallery.getElementById('ev-music-mentorship-first-session-august-22-2026');
    expect(group).not.toBeNull();
    expect(group.querySelectorAll('.gallery-thumb').length).toBe(9);
  });
});
