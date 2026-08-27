import { describe, expect, it } from 'vitest';
import { loadPage } from './helpers.js';

const PAGES = [
  'index.html',
  'our-mission.html',
  'the-team.html',
  'events.html',
  'gallery.html',
  'contact.html',
  'privacy.html'
];

describe('sitewide footer copyright year', () => {
  PAGES.forEach(page => {
    it(`${page} footer copyright includes the current year`, () => {
      const doc = loadPage(page);
      const text = doc.querySelector('footer.site-footer p').textContent;
      expect(text).toContain('2026');
    });
  });
});
