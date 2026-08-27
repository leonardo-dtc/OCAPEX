import { describe, expect, it } from 'vitest';
import { loadPage } from './helpers.js';

describe('index.html markup', () => {
  const doc = loadPage('index.html');

  it('does not set aria-hidden on the flyer modal wrapper', () => {
    const modal = doc.getElementById('flyerModal');
    expect(modal.hasAttribute('aria-hidden')).toBe(false);
  });

  it('hides the close button glyph from its accessible name', () => {
    const closeBtn = doc.querySelector('.flyer-modal-close');
    const glyph = closeBtn.querySelector('span');
    expect(closeBtn.getAttribute('aria-label')).toBe('Close');
    expect(glyph.getAttribute('aria-hidden')).toBe('true');
  });

  it('has a skip link pointing at the main landmark', () => {
    const skip = doc.querySelector('.skip-link');
    const main = doc.querySelector('main#main-content');
    expect(skip).not.toBeNull();
    expect(skip.getAttribute('href')).toBe('#main-content');
    expect(main).not.toBeNull();
  });

  it('has exactly one main landmark', () => {
    expect(doc.querySelectorAll('main').length).toBe(1);
  });

  it('server-renders navigation links to every other page', () => {
    const hrefs = Array.from(doc.querySelectorAll('#siteNav a')).map(a => a.getAttribute('href'));
    expect(hrefs).toEqual([
      '/',
      '/our-mission.html',
      '/the-team.html',
      '/events.html',
      '/mentorship.html',
      '/gallery.html',
      '/contact.html'
    ]);
  });

  it('marks the current page link as active', () => {
    const active = doc.querySelectorAll('#siteNav a.is-active');
    expect(active.length).toBe(1);
    expect(active[0].getAttribute('href')).toBe('/');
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

  it('has a canonical link', () => {
    const canonical = doc.querySelector('link[rel="canonical"]');
    expect(canonical.getAttribute('href')).toBe('https://ocapex.com/');
  });

  it('has a favicon', () => {
    expect(doc.querySelector('link[rel="icon"]')).not.toBeNull();
  });

  it('has Open Graph and Twitter card tags', () => {
    expect(doc.querySelector('meta[property="og:title"]')).not.toBeNull();
    expect(doc.querySelector('meta[property="og:description"]')).not.toBeNull();
    expect(doc.querySelector('meta[property="og:image"]')).not.toBeNull();
    expect(doc.querySelector('meta[property="og:url"]')).not.toBeNull();
    expect(doc.querySelector('meta[name="twitter:card"]')).not.toBeNull();
  });

  it('sends a Content-Security-Policy meta tag', () => {
    expect(doc.querySelector('meta[http-equiv="Content-Security-Policy"]')).not.toBeNull();
  });

  it('has at least 300 words of body copy', () => {
    const text = doc.body.textContent.replace(/\s+/g, ' ').trim();
    const wordCount = text.split(' ').filter(Boolean).length;
    expect(wordCount).toBeGreaterThanOrEqual(300);
  });

  it('sets width/height on every image to prevent layout shift', () => {
    const dimensions = {
      'who-we-are-1.jpg': [1150, 862],
      'who-we-are-2.jpg': [1150, 862],
      'who-we-are-3.jpg': [1150, 862],
      'who-we-are-4.jpg': [1150, 887],
      'who-we-are-5.jpg': [1150, 741],
      // values-photo.jpg is 635x330 on disk; its container only fixes CSS
      // width and derives height from `aspect-ratio: 16/10`, and (in this
      // rendering engine) an HTML height attribute overrides that derived
      // height instead of the ratio winning -- so these attrs intentionally
      // match the *displayed* 16:10 box, not the file's native pixels.
      'values-photo.jpg': [480, 300],
      '1020.jpeg': [780, 1200]
    };
    doc.querySelectorAll('img').forEach(img => {
      const filename = img.getAttribute('src').split('/').pop();
      const [w, h] = dimensions[filename];
      expect(img.getAttribute('width')).toBe(String(w));
      expect(img.getAttribute('height')).toBe(String(h));
    });
  });

  it('lazy-loads below-the-fold images but not the first visible slide', () => {
    const firstSlide = doc.querySelector('.photo-slideshow-img.is-active');
    expect(firstSlide.getAttribute('loading')).not.toBe('lazy');

    const belowFold = ['who-we-are-4.jpg', 'who-we-are-5.jpg', 'values-photo.jpg', '1020.jpeg'];
    belowFold.forEach(filename => {
      const img = Array.from(doc.querySelectorAll('img'))
        .find(el => el.getAttribute('src').endsWith(filename));
      expect(img.getAttribute('loading')).toBe('lazy');
    });
  });

  it('prioritizes the likely-LCP hero image', () => {
    const firstSlide = doc.querySelector('.photo-slideshow-img.is-active');
    expect(firstSlide.getAttribute('fetchpriority')).toBe('high');
    const preload = doc.querySelector('link[rel="preload"][as="image"]');
    expect(preload.getAttribute('href')).toBe('/photos/home/who-we-are-1.jpg');
  });
});
