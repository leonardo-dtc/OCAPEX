import { describe, expect, it } from 'vitest';
import { loadPage } from './helpers.js';

describe('privacy.html markup', () => {
  const doc = loadPage('privacy.html');

  it('has a skip link and exactly one main landmark', () => {
    const skip = doc.querySelector('.skip-link');
    expect(skip.getAttribute('href')).toBe('#main-content');
    expect(doc.querySelectorAll('main#main-content').length).toBe(1);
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

  it('has canonical, favicon, and CSP tags', () => {
    expect(doc.querySelector('link[rel="canonical"]').getAttribute('href')).toBe('https://ocapex.com/privacy.html');
    expect(doc.querySelector('link[rel="icon"]')).not.toBeNull();
    expect(doc.querySelector('meta[http-equiv="Content-Security-Policy"]')).not.toBeNull();
  });

  it('links to the contact email for privacy questions', () => {
    const link = doc.querySelector('a[href^="mailto:"]');
    expect(link.getAttribute('href')).toBe('mailto:orangechamber@gmail.com');
  });
});
