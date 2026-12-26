import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { JSDOM } from 'jsdom';
import { afterEach, describe, expect, it } from 'vitest';
import EssayChart from '../../src/components/home/EssayChart.astro';
import { events } from '../../src/data/events';
import type { OcEvent } from '../../src/data/types';

// Adding the next concert is one data edit (2026-11-08 spec), whatever its year: the chart builds,
// with a column for the new year and the ring in it, and its words count the new concert.
// The built site holds only today's data, so the extra event is added here, then taken out again.

const JAN: OcEvent = { id: 'ev-test-january-2027', title: 'A January 2027 concert', date: '2027-01-15', venueId: 'ann-storck-center', type: 'partnership', status: 'tentative' };
const savedToday = process.env.SITE_TODAY;
afterEach(() => {
  const i = events.findIndex((e) => e.id === JAN.id);
  if (i >= 0) events.splice(i, 1);
  if (savedToday === undefined) delete process.env.SITE_TODAY;
  else process.env.SITE_TODAY = savedToday;
});
const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

async function render(extra: OcEvent, today: string): Promise<Document> {
  events.push(extra);
  process.env.SITE_TODAY = today;
  const container = await AstroContainer.create();
  const html = await container.renderToString(EssayChart, { props: { listed: 'archive' } });
  return new JSDOM(`<body>${html}</body>`).window.document;
}

describe('the homepage chart, with a concert planned in January 2027', () => {
  it('builds and draws it: a ring, named in the legend', async () => {
    const doc = await render(JAN, '2026-12-31');
    const ring = [...doc.querySelectorAll('.g-dots .dot-btn')].find((b) => b.getAttribute('aria-label')?.includes(JAN.title));
    expect(ring?.classList.contains('is-next')).toBe(true);
    const model = JSON.parse(doc.querySelector('script[data-essay-model]')?.textContent ?? '{}');
    expect(model.dots.find((d: { date: string }) => d.date === JAN.date)).toMatchObject({ year: 2027, status: 'next' });
    expect([...doc.querySelectorAll('.essay__legend li')].map(text)).toContain('Our next concert');
  });

  it('still builds once it is played, and counts it', async () => {
    const doc = await render({ ...JAN, status: 'confirmed' }, '2027-02-01');
    expect(text(doc.querySelector('[data-note="year"]'))).toContain('and 1 in 2027');
  });
});
