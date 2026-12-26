import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { DIST, listHtml, loadPage } from './helpers';

describe('performance budgets (spec section 13)', () => {
  it('total gzipped JS under dist/_astro is at most 120 KB', () => {
    const dir = join(DIST, '_astro');
    const files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.js'));
    expect(files.length).toBeGreaterThan(0);
    const total = files.reduce((s, f) => s + gzipSync(readFileSync(join(dir, f))).length, 0);
    expect(total, `${(total / 1024).toFixed(1)} KB gzipped`).toBeLessThanOrEqual(120 * 1024);
  });

  it('the homepage hero image file is at most 300 KB', () => {
    const doc = loadPage('index.html');
    const img = doc.querySelector('main img[fetchpriority="high"]') ?? doc.querySelector('.hero img, [data-hero] img, main img');
    expect(img, 'hero img').not.toBeNull();
    const candidates = new Set<string>();
    const add = (set: string | null) =>
      (set ?? '').split(',').forEach((c) => {
        const u = c.trim().split(/\s+/)[0];
        if (u) candidates.add(u);
      });
    add(img!.getAttribute('srcset'));
    const src = img!.getAttribute('src');
    if (src) candidates.add(src);
    img!.parentElement?.querySelectorAll('source').forEach((s) => add(s.getAttribute('srcset')));
    expect(candidates.size).toBeGreaterThan(0);
    for (const u of candidates) {
      const path = join(DIST, decodeURIComponent(u.split('?')[0]));
      expect(existsSync(path), u).toBe(true);
      expect(statSync(path).size, u).toBeLessThanOrEqual(300 * 1024);
    }
  });

  it('dist/_astro ships no original photo that no built file references (M12)', () => {
    const dir = join(DIST, '_astro');
    const originals = readdirSync(dir).filter((f) => /\.(jpe?g|png)$/i.test(f));
    const built = readdirSync(DIST, { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.(html|css|js|xml|json)$/.test(f))
      .map((f) => readFileSync(join(DIST, f), 'utf8'))
      .join('\n');
    const unused = originals.filter((f) => !built.includes(f));
    expect(unused, unused.join('\n')).toEqual([]);
  });

  it('every img in every page has width, height and alt', () => {
    const missing: string[] = [];
    for (const file of listHtml()) {
      loadPage(file).querySelectorAll('img').forEach((img, i) => {
        const decorative = img.getAttribute('alt') === '' && (img.getAttribute('aria-hidden') === 'true' || img.getAttribute('role') === 'presentation' || img.getAttribute('role') === 'none');
        if (!img.hasAttribute('width') || !img.hasAttribute('height')) missing.push(`${file} img#${i} width/height`);
        if (!img.hasAttribute('alt') || (img.getAttribute('alt') === '' && !decorative)) missing.push(`${file} img#${i} alt (${img.getAttribute('src')})`);
      });
    }
    expect(missing).toEqual([]);
  });
});
