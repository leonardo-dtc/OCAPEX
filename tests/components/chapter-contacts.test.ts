import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { JSDOM } from 'jsdom';
import { afterEach, describe, expect, it } from 'vitest';
import Host from '../../src/pages/host-a-visit.astro';
import Join from '../../src/pages/join.astro';
import Contact from '../../src/pages/contact.astro';
import WaysIn from '../../src/components/home/WaysIn.astro';
import { decisions } from '../../src/data/decisions';

// Host a Visit and Join read decisions.chapterContacts the same way (spec section 9): null, {} and a
// chapter left out all mean the main line; a chapter's own number takes its links. The built site
// can only hold today's value (null), so the other values are rendered here.

const MAIN = 'sms:+17867866003';
const OWN = 'sms:+19785550123';
const PAGES = { 'host-a-visit': { page: Host, path: '/host-a-visit.html' }, join: { page: Join, path: '/join.html' } } as const;
const saved = decisions.chapterContacts;
afterEach(() => {
  decisions.chapterContacts = saved;
});
const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

async function render(name: keyof typeof PAGES, contacts: typeof decisions.chapterContacts): Promise<Document> {
  decisions.chapterContacts = contacts;
  const container = await AstroContainer.create({ astroConfig: { site: 'https://ocapex.com' } } as never);
  const { page, path } = PAGES[name];
  const html = await container.renderToString(page, { request: new Request(`https://ocapex.com${path}`) });
  return new JSDOM(html).window.document;
}

/** Every sms link inside each chapter's part of the "Where are you?" choice, by chapter. */
function chapterLinks(doc: Document): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const el of doc.querySelectorAll('[data-where] [data-chapter]')) {
    const id = el.getAttribute('data-chapter')!;
    out[id] = [...(out[id] ?? []), ...[...el.querySelectorAll('a[href^="sms:"]')].map((a) => a.getAttribute('href')!)];
  }
  return out;
}
const startsWith = (hrefs: string[], line: string) => hrefs.length > 0 && hrefs.every((h) => h === line || h.startsWith(`${line}?`));

describe.each(Object.keys(PAGES) as (keyof typeof PAGES)[])('%s: chapter contacts', (name) => {
  it.each([['null', null], ['{}', {}]] as const)('sends both chapters to the main line when the decision is %s', async (_, contacts) => {
    const links = chapterLinks(await render(name, contacts));
    expect(startsWith(links['south-florida'], MAIN)).toBe(true);
    expect(startsWith(links.groton, MAIN)).toBe(true);
  });

  it("sends Groton to its own number and South Florida to the main line when only Groton has one", async () => {
    const doc = await render(name, { groton: '(978) 555-0123' });
    const links = chapterLinks(doc);
    expect(startsWith(links['south-florida'], MAIN)).toBe(true);
    expect(startsWith(links.groton, OWN)).toBe(true);
    expect(text(doc.querySelector('main'))).toContain('(786) 786-6003 in South Florida, or (978) 555-0123 around Groton, Massachusetts');
  });

  it('fails, naming decisions.ts, when a chapter contact is not a phone number', async () => {
    await expect(render(name, { groton: 'ask Leo' })).rejects.toThrow(/src\/data\/decisions\.ts/);
  });
});

// The homepage's Three ways in and Contact also speak to readers around Groton: they print the
// number the same way (chapterLinesText) and link each number to its own line.
const SPOTS = {
  'home, three ways in': { page: WaysIn, path: '/', at: '.way--2' },
  contact: { page: Contact, path: '/contact.html', at: '.contact__line' },
} as const;

async function renderSpot(name: keyof typeof SPOTS, contacts: typeof decisions.chapterContacts): Promise<Element | null> {
  decisions.chapterContacts = contacts;
  const container = await AstroContainer.create({ astroConfig: { site: 'https://ocapex.com' } } as never);
  const { page, path, at } = SPOTS[name];
  const html = await container.renderToString(page, { request: new Request(`https://ocapex.com${path}`) });
  return new JSDOM(html).window.document.querySelector(at);
}
const links = (el: Element | null) => [...(el?.querySelectorAll('a[href^="sms:"]') ?? [])].map((a) => [text(a), a.getAttribute('href')]);

describe.each(Object.keys(SPOTS) as (keyof typeof SPOTS)[])('%s: chapter contacts', (name) => {
  it.each([['null', null], ['{}', {}]] as const)('prints and links the main line once when the decision is %s', async (_, contacts) => {
    const el = await renderSpot(name, contacts);
    expect(links(el)).toEqual([['(786) 786-6003', MAIN]]);
    expect(text(el)).not.toContain('South Florida, or');
  });

  it('prints both numbers, each with where it is for, and links each to its own line once Groton has one', async () => {
    const el = await renderSpot(name, { groton: '(978) 555-0123' });
    expect(text(el)).toContain('(786) 786-6003 in South Florida, or (978) 555-0123 around Groton, Massachusetts');
    expect(links(el)).toEqual([['(786) 786-6003', MAIN], ['(978) 555-0123', OWN]]);
  });

  it('fails, naming decisions.ts, when a chapter contact is not a phone number', async () => {
    await expect(renderSpot(name, { groton: 'ask Leo' })).rejects.toThrow(/src\/data\/decisions\.ts/);
  });
});

describe('contact: donation questions', () => {
  it('send givers to the main line, the one the Give notice names, by number once the chapters have their own', async () => {
    decisions.chapterContacts = { groton: '(978) 555-0123' };
    const { open } = decisions.donation;
    decisions.donation.open = true;
    const container = await AstroContainer.create({ astroConfig: { site: 'https://ocapex.com' } } as never);
    const html = await container.renderToString(Contact, { request: new Request('https://ocapex.com/contact.html') });
    decisions.donation.open = open;
    const give = [...new JSDOM(html).window.document.querySelectorAll('.asks li')].find((li) => /donation/.test(li.textContent ?? ''));
    expect(text(give)).toContain('or text us at (786) 786-6003.');
    expect(text(give)).not.toContain('the same number');
  });
});
