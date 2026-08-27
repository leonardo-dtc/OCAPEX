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

describe('sitewide footer privacy link', () => {
  PAGES.forEach(page => {
    it(`${page} footer links to the privacy policy`, () => {
      const doc = loadPage(page);
      const link = doc.querySelector('footer.site-footer a[href="/privacy.html"]');
      expect(link).not.toBeNull();
    });
  });
});
