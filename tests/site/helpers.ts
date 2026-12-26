import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';

export const DIST = join(process.cwd(), 'dist');

export function loadPage(file: string): Document {
  const html = readFileSync(join(DIST, file), 'utf8');
  return new JSDOM(html).window.document;
}

/** Everything a page says about a dot or a place: its text, plus the labels and tooltips held in attributes. */
export function saidText(doc: Document): string {
  const body = doc.body.cloneNode(true) as HTMLElement;
  body.querySelectorAll('script, style, template').forEach((el) => el.remove());
  const attrs = [...body.querySelectorAll('[aria-label], [data-place], [title], [alt]')].flatMap((el) =>
    ['aria-label', 'data-place', 'title', 'alt'].map((a) => el.getAttribute(a) ?? ''),
  );
  return [body.textContent ?? '', ...attrs].join('\n');
}

export function listHtml(): string[] {
  return readdirSync(DIST, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.html'))
    .sort();
}
