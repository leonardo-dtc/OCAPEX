import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { decisions } from '../../src/data/decisions';
import { DIST, listHtml, loadPage } from './helpers';

// The "AI kit" the Visual Essay design bans from every built page (spec section 3): eyebrow labels,
// all-caps labels, arrows on links, " · " meta strings and em dashes. Plus "simplified", which the
// spec rules out everywhere, and the Donate link every page's header carries.

const files = listHtml();
const isRedirect = (doc: Document) => doc.querySelector('meta[http-equiv="refresh"]') !== null;

/** Text a reader meets: the body's text (scripts, styles and any `skip` elements left out) and the alt and aria-label values. */
function readerText(doc: Document, skip = ''): string {
  const body = doc.body.cloneNode(true) as HTMLElement;
  body.querySelectorAll(['script, style, template', skip].filter(Boolean).join(', ')).forEach((el) => el.remove());
  const attrs = [...body.querySelectorAll('[alt], [aria-label]')].flatMap((el) => [
    el.getAttribute('alt') ?? '',
    el.getAttribute('aria-label') ?? '',
  ]);
  return [body.textContent ?? '', ...attrs].join('\n');
}

/** Every stylesheet the page uses: its inline <style> blocks and any linked file in dist. */
function pageCss(doc: Document): string {
  const inline = [...doc.querySelectorAll('style')].map((s) => s.textContent ?? '');
  const linked = [...doc.querySelectorAll('link[rel="stylesheet"]')]
    .map((l) => join(DIST, l.getAttribute('href') ?? ''))
    .filter((path) => existsSync(path))
    .map((path) => readFileSync(path, 'utf8'));
  return [...inline, ...linked].join('\n');
}

/** What a search result or a shared link shows: the title and the meta, Open Graph and Twitter descriptions. */
function headText(doc: Document): string {
  const metas = [...doc.querySelectorAll('meta[name="description"], meta[property^="og:"], meta[name^="twitter:"]')]
    .filter((m) => !/image|url|type|card|site_name/.test(m.getAttribute('property') ?? m.getAttribute('name') ?? ''))
    .map((m) => m.getAttribute('content') ?? '');
  return [doc.title, ...metas].join('\n');
}

describe.each(files)('kit: %s', (file) => {
  const html = readFileSync(join(DIST, file), 'utf8');
  const doc = loadPage(file);
  const text = readerText(doc);
  const head = headText(doc);

  it('has no arrow on any link or button text', () => {
    expect(text).not.toContain('→');
  });

  it('has no middle-dot meta strings', () => {
    expect(text).not.toContain('·');
  });

  it('has no em dashes', () => {
    // Quoted titles in <cite> keep their published punctuation; the rule is for our own copy.
    expect(readerText(doc, 'cite')).not.toContain('—');
  });

  it('keeps the title and descriptions free of arrows, middle dots and em dashes', () => {
    expect(doc.title.length).toBeGreaterThan(0);
    for (const banned of ['→', '·', '—']) expect(head, banned).not.toContain(banned);
  });

  it('has no eyebrow labels', () => {
    expect(doc.querySelectorAll('.eyebrow').length).toBe(0);
  });

  it('sets nothing in all caps with text-transform (the sr-only utility aside)', () => {
    const css = pageCss(doc).replace(/\.sr-only\s*\{[^}]*\}/g, '');
    expect(css).not.toMatch(/text-transform\s*:\s*uppercase/i);
  });

  it('names the chart’s marks as the legend does, never "hollow" (dashed is still to be confirmed, the ring our next concert)', () => {
    expect(text).not.toMatch(/\bhollow\b/i);
  });

  it('never says "simplified"', () => {
    expect(html).not.toMatch(/simplified/i);
  });

  it.runIf(decisions.donation.open && !isRedirect(doc))('has a Donate link to /donate.html in the header', () => {
    const links = [...doc.querySelectorAll('header.site-header a')];
    const donate = links.filter((a) => a.textContent?.trim() === 'Donate');
    expect(donate.length).toBeGreaterThanOrEqual(1);
    for (const a of donate) expect(a.getAttribute('href')).toBe('/donate.html');
  });

  it('keeps the stage color off the light grounds (spec section 3): only the dark lightbox uses it', () => {
    const rules = [...pageCss(doc).matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[2].includes('var(--stage)'));
    for (const [, selector] of rules) expect(selector.trim()).toMatch(/lightbox/);
  });

  it.skipIf(isRedirect(doc))('loads Golos Text and Mynerve, and no Libre Caslon or Archivo', () => {
    const css = pageCss(doc);
    expect(css).toMatch(/font-family:\s*["']?Golos Text/);
    expect(css).toMatch(/font-family:\s*["']?Mynerve/);
    expect(css).not.toMatch(/Libre Caslon|Archivo/);
  });
});

describe('controls without JavaScript (2026-12-22)', () => {
  it('lays tab panels over one another only where the script can switch them', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync('src/styles/controls.css', 'utf8');
    const stack = css.indexOf('.tabs--stack .tabs__panels { display: grid; }');
    expect(stack).toBeGreaterThan(-1);
    expect(css.slice(css.lastIndexOf('@media', stack), stack)).toContain('(scripting: enabled)');
  });
});
