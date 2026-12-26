import { describe, expect, it } from 'vitest';

const C = {
  paper: '#F6EFE4',
  paperDeep: '#ECDFC9',
  ink: '#2B1E14',
  umber: '#5B4433',
  varnish: '#8C2F23',
  rosin: '#B9772E',
  stage: '#120D09',
  spotlight: '#F2C48D',
  houseText: '#F4EBDD',
  wash: '#E9CFA6',
  // The logo only.
  orange: '#DF7E2B',
  leaf: '#4A6B3A',
  gold: '#E3A23C',
};

/** color-mix(in srgb, a p%, b): the way tokens.css derives --varnish-deep. */
function mix(a: string, b: string, p: number): string {
  const ch = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [x, y] = [ch(a), ch(b)];
  return `#${x.map((v, i) => Math.round(v * p + y[i] * (1 - p)).toString(16).padStart(2, '0')).join('')}`;
}
const varnishDeep = mix(C.varnish, C.ink, 0.72);

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('palette contrast (WCAG AA, 4.5:1)', () => {
  const pairs: [string, string, string][] = [
    ['ink/paper', C.ink, C.paper],
    ['umber/paper', C.umber, C.paper],
    ['varnish/paper', C.varnish, C.paper],
    ['ink/paper-deep', C.ink, C.paperDeep],
    ['house-text/stage', C.houseText, C.stage],
    ['spotlight/stage', C.spotlight, C.stage],
    // Homepage: partner and listing labels on the deep sections.
    ['umber/paper-deep', C.umber, C.paperDeep],
    ['varnish/paper-deep', C.varnish, C.paperDeep],
    // Homepage first visit: text over the brightest point of the static spotlight (20% glow).
    ['house-text/spotlight glow', C.houseText, '#3F3223'],
    ['spotlight/spotlight glow', C.spotlight, '#3F3223'],
    // Visual Essay: link text on the full highlighter, on paper-deep sections too.
    ['ink/wash', C.ink, C.wash],
    // The primary button, at rest and on hover or press.
    ['paper/varnish', C.paper, C.varnish],
    ['paper/varnish-deep', C.paper, varnishDeep],
    // The ink band: footer text, its links and the chapters line.
    ['house-text/ink', C.houseText, C.ink],
    ['spotlight/ink', C.spotlight, C.ink],
    // Handwritten status notes in varnish on both light grounds.
    ['varnish/paper-deep (hand)', C.varnish, C.paperDeep],
  ];
  for (const [name, fg, bg] of pairs) {
    it(`${name} is at least 4.5:1`, () => {
      expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('text links on the ink band keep house-text above 4.5:1 on their hover and press highlighter', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync('src/styles/global.css', 'utf8');
    expect(css).toContain('--lit: color-mix(in srgb, var(--spotlight) 22%, var(--ink));');
    expect(css).toMatch(/main \.on-ink a:where\(:not\(\[class\]\)\)/);
    const lit = mix(C.spotlight, C.ink, 0.22);
    expect(ratio(C.houseText, lit)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(C.houseText, C.ink)).toBeGreaterThanOrEqual(4.5);
    // The underline itself is a graphic: 3:1 against the band.
    expect(ratio(C.spotlight, C.ink)).toBeGreaterThanOrEqual(3);
  });

  it('focus rings keep 3:1 on their surfaces', () => {
    // Light grounds: an ink ring with a paper gap.
    expect(ratio(C.ink, C.paper)).toBeGreaterThanOrEqual(3);
    expect(ratio(C.ink, C.paperDeep)).toBeGreaterThanOrEqual(3);
    // The ink band and the old stage scene: a spotlight ring.
    expect(ratio(C.spotlight, C.ink)).toBeGreaterThanOrEqual(3);
    expect(ratio(C.spotlight, C.stage)).toBeGreaterThanOrEqual(3);
    // The solid varnish door card: a paper ring.
    expect(ratio(C.paper, C.varnish)).toBeGreaterThanOrEqual(3);
  });

  it('derives varnish-deep from varnish and ink as tokens.css does', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync('src/styles/tokens.css', 'utf8');
    expect(css).toMatch(/--varnish-deep:\s*color-mix\(in srgb, var\(--varnish\) 72%, var\(--ink\)\)/);
    expect(varnishDeep).toBe('#712a1f');
  });

  it('rosin/paper is below 4.5:1, so rosin is decorative only', () => {
    expect(ratio(C.rosin, C.paper)).toBeLessThan(4.5);
  });

  it('draws every copy of the logo from the same two drawings, in the site’s colors', async () => {
    const { readFileSync } = await import('node:fs');
    const read = (f: string) => readFileSync(f, 'utf8');
    const colors = (svg: string) => [...new Set([...svg.matchAll(/#[0-9A-Fa-f]{6}\b/g)].map((m) => m[0].toUpperCase()))];
    // The smile and the staff lines are the logo's alone; its disc is the white of the photo prints.
    const own = ['#F6D08A', '#D9C4A2', '#FFFAF2'];
    const mark = read('src/assets/logo/mark.svg');
    const badge = read('src/assets/logo/badge.svg');
    for (const hex of [...colors(mark), ...colors(badge)]) expect([...Object.values(C), ...own], hex).toContain(hex);
    expect(colors(mark)).toEqual(expect.arrayContaining([C.orange, C.leaf]));
    // public/ is written by scripts/build-logo.mjs: run it again after changing a drawing.
    const shapes = (svg: string) => [...svg.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
    expect(read('public/logo.svg')).toBe(badge);
    expect(shapes(read('public/favicon.svg'))).toEqual(shapes(mark));
  });

  it('tokens.css declares the same hex values', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync('src/styles/tokens.css', 'utf8').toUpperCase();
    for (const hex of Object.values(C)) expect(css).toContain(hex);
  });
});
