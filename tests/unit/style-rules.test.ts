import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Two rules of the look that are easy to break from one page's own styles (Leonardo, 2026-12-22).
const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.(astro|css)$/.test(f));
/** Every CSS rule of a source file: its selector and what it sets. */
const rules = (file: string) =>
  [...readFileSync(join('src', file), 'utf8').matchAll(/([^{};]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));

describe('style rules', () => {
  it('leaves every link’s underline to the shared rule, so that all of them rise on hover', () => {
    const own = files
      .filter((f) => f !== 'styles/global.css' && f !== 'layouts/Redirect.astro')
      .flatMap((f) => rules(f).filter((r) => /(^|[\s,>])a(:[\w-]+)?$|\.link-hl/.test(r.selector) && /background(-size)?:|text-decoration: underline/.test(r.body)).map((r) => `${f}: ${r.selector}`));
    expect(own).toEqual([]);
  });

  it('gives every other pencil underline a hover of its own', () => {
    for (const f of files) {
      const all = rules(f);
      for (const r of all.filter((x) => /100% 0 no-repeat|background-size: 100% [\w.]+, 100% 0;/.test(x.body))) {
        const name = r.selector.split(/[\s.]+/).at(-1)!;
        expect(all.some((x) => x.selector.includes(':hover') && x.selector.includes(name) && /background-size: 100% [\w.]+, 100% [1-9]/.test(x.body)), `${f}: ${r.selector}`).toBe(true);
      }
    }
  });

  it('hides the team sheet’s arrows when a chapter has one person to show', () => {
    expect(readFileSync('src/components/PersonCard.astro', 'utf8')).toContain('.person-sheet__foot[hidden] { display: none; }');
  });

  it('draws no dark line between sections or over a list: the grounds change color instead', () => {
    const lines = files.flatMap((f) => rules(f).filter((r) => /border-(top|bottom|block)[\w-]*: ?[\d.]+px solid var\(--(ink|rule)\)/.test(r.body)).map((r) => `${f}: ${r.selector}`));
    expect(lines).toEqual([]);
    const global = readFileSync('src/styles/global.css', 'utf8');
    expect(global).toMatch(/main > section:nth-of-type\(even\)\) \{ --ground: var\(--paper-deep\); --tile: var\(--paper\); \}/);
  });
});
