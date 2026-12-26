import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import NextUp from '../../src/components/archive/NextUp.astro';
import type { OcEvent } from '../../src/data/types';

async function render(events: OcEvent[], today: string): Promise<Document> {
  const container = await AstroContainer.create();
  const html = await container.renderToString(NextUp, { props: { events, today } });
  return new JSDOM(`<body>${html}</body>`).window.document;
}

const ev = (id: string, date: string, venueId: string, o: Partial<OcEvent> = {}): OcEvent => ({
  id, title: `Title ${id}`, date, venueId, type: 'community', status: 'confirmed', ...o,
});
const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

// Mentorship sessions recur: one will be the latest past event, and one the next on the calendar.
const today = '2026-11-28';
const events = [
  ev('ev-concert-past', '2026-10-01', 'rivercourt-residences', { chapter: 'groton' }),
  ev('ev-session-past', '2026-11-20', 'taft-street-baptist-church', { type: 'mentorship' }),
  ev('ev-session-next', '2026-12-01', 'taft-street-baptist-church', { type: 'mentorship' }),
  ev('ev-concert-next', '2026-12-08', 'ann-storck-center', { type: 'partnership', status: 'tentative' }),
];

describe('NextUp: what is coming up, at the top of the Archive', () => {
  it('says nothing about past events: they are the list', async () => {
    const doc = await render(events, today);
    expect(text(doc.body)).not.toContain('-past');
    expect(text(doc.body)).not.toContain('Most recent');
  });

  it('is not there at all when nothing is coming up', async () => {
    const doc = await render(events, '2027-03-01');
    expect(doc.querySelector('article')).toBeNull();
  });

  it('calls out the next concert, and lists the session before it as a session, with its own id', async () => {
    const doc = await render(events, today);
    const next = doc.querySelector('[data-end="next"]');
    expect(next?.id).toBe('ev-concert-next');
    expect(text(next?.querySelector('.end__title'))).toBe('Title ev-concert-next');
    const session = doc.getElementById('ev-session-next');
    expect(session?.classList.contains('entry')).toBe(true);
    expect(session?.querySelector('.entry__status')).toBeNull(); // the square says it is not a concert
    expect(text(session)).toContain('Taft Street Baptist Church, 7241 Taft St, Pembroke Pines, FL.');
    expect(text(session)).not.toMatch(/FL\. Church/); // a session has no kind of place
    expect(session?.querySelector('.square')).not.toBeNull();
  });

  it('still lists an upcoming session when no concert is coming up', async () => {
    const doc = await render(events.filter((e) => e.id !== 'ev-concert-next'), today);
    expect(doc.querySelector('.end__dot.is-next')).toBeNull();
    expect(text(doc.getElementById('ev-session-next'))).toContain('Title ev-session-next');
  });
});
