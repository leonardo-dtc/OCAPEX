import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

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

describe('self-hosted fonts', () => {
  it('style.css declares local @font-face rules for both families', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/style.css'), 'utf-8');
    expect(css).toMatch(/@font-face[\s\S]*?Cormorant Garamond[\s\S]*?\/fonts\/cormorant-garamond-variable\.woff2/);
    expect(css).toMatch(/@font-face[\s\S]*?Work Sans[\s\S]*?\/fonts\/work-sans-variable\.woff2/);
  });

  PAGES.forEach(page => {
    it(`${page} does not load fonts from Google's servers`, () => {
      const doc = loadPage(page);
      const html = doc.documentElement.outerHTML;
      expect(html).not.toContain('fonts.googleapis.com');
      expect(html).not.toContain('fonts.gstatic.com');
    });
  });
});
