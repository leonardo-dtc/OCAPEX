import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { DIST, listHtml } from './helpers';

const axeSource = readFileSync(join(process.cwd(), 'node_modules/axe-core/axe.min.js'), 'utf8');

async function audit(file: string) {
  const html = readFileSync(join(DIST, file), 'utf8');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: `https://ocapex.com/${file}` });
  dom.window.eval(axeSource);
  const axe = (dom.window as unknown as { axe: { run: (ctx: unknown, opts: unknown) => Promise<{ violations: { id: string; impact: string; nodes: { target: unknown[] }[] }[] }> } }).axe;
  const result = await axe.run(dom.window.document, { rules: { 'color-contrast': { enabled: false } } });
  dom.window.close();
  return result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
}

describe('axe accessibility, every built page (color contrast is covered by the token test)', () => {
  const pages = listHtml();
  it('finds the built pages', () => expect(pages.length).toBeGreaterThanOrEqual(16));
  for (const file of pages) {
    it(`${file} has no serious or critical violations`, async () => {
      const bad = await audit(file);
      expect(bad.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
    }, 30000);
  }
});
