import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { JSDOM } from 'jsdom';

export function loadPage(relativePath) {
  const filePath = resolve(process.cwd(), relativePath);
  const html = readFileSync(filePath, 'utf-8');
  return new JSDOM(html).window.document;
}
