import { describe, expect, it } from 'vitest';
import { decisions } from '../../src/data/decisions';
import { chapters } from '../../src/data/chapters';
import { people } from '../../src/data/people';
import { chapterLine } from '../../src/lib/chapters';
import { listHtml, loadPage } from './helpers';

// Spec section 6 and 9: the organization is in South Florida and Massachusetts, every page says so
// where it describes place, and the Groton chapter is carried through the pages.

const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
const main = (file: string) => text(loadPage(file).querySelector('main'));
const smsBody = (a: Element) => decodeURIComponent((a.getAttribute('href') ?? '').split('body=')[1] ?? '');
/** The page's words: its body without scripts and styles, its title and its description. */
function words(doc: Document): string {
  const body = doc.body.cloneNode(true) as HTMLElement;
  body.querySelectorAll('script, style').forEach((el) => el.remove());
  return [doc.title, doc.querySelector('meta[name="description"]')?.getAttribute('content') ?? '', text(body)].join('\n');
}

describe('place wording on every page', () => {
  it.each(listHtml())('%s never says "across South Florida"', (file) => {
    const found = words(loadPage(file)).match(/.{0,60}across South Florida.{0,20}/)?.[0];
    expect(found, found).toBeUndefined();
  });

  it.each(['index.html', 'impact.html', 'our-story.html', 'archive.html', 'programs.html', 'host-a-visit.html', 'join.html'])(
    '%s names Massachusetts',
    (file) => expect(main(file)).toContain('Massachusetts'),
  );

  // A data row may give a place as "Groton, MA" (the Archive's and the places lists' city and state);
  // so does the chapter's label, "Notes of Giving (Groton, MA)". A sentence never does.
  it.each(['our-story.html', 'programs.html', 'the-team.html', 'host-a-visit.html', 'join.html', 'contact.html', 'media-standard.html', 'privacy.html', '404.html'])(
    '%s writes Groton, Massachusetts in its sentences, never Groton, MA',
    (file) => {
      const body = loadPage(file).querySelector('main')!.cloneNode(true) as HTMLElement;
      body.querySelectorAll('.row .meta').forEach((el) => el.remove());
      expect(text(body).replaceAll('Notes of Giving (Groton, MA)', '')).not.toContain('Groton, MA');
    },
  );
});

describe('the Groton chapter through the pages', () => {
  it("Our Story's timeline has the second chapter's milestone", () => {
    const tl = loadPage('our-story.html').getElementById('timeline');
    expect(text(tl)).toContain('A second chapter, Notes of Giving, opens in Groton, Massachusetts');
    expect(text(tl)).toContain('RiverCourt Residences, November 1, 2026');
  });

  it.each(['host-a-visit.html', 'join.html'])('%s asks where you are, offering the two chapters', (file) => {
    const doc = loadPage(file);
    const choices = [...doc.querySelectorAll('[data-where]')];
    expect(choices.length).toBeGreaterThan(0);
    for (const choice of choices) {
      const options = [...choice.querySelectorAll('[data-chapter]')];
      expect(options.map((o) => o.getAttribute('data-chapter'))).toEqual(chapters.map((c) => c.id));
      expect(text(options[0])).toContain('South Florida');
      expect(text(options[1])).toContain('Groton, Massachusetts');
      expect(text(options[1])).toContain('Notes of Giving, our second chapter, since 2026.');
      for (const o of options) {
        const links = [...o.querySelectorAll('a[href^="sms:"]')];
        expect(links.length, o.getAttribute('data-chapter')!).toBeGreaterThan(0);
        const id = o.getAttribute('data-chapter') as (typeof chapters)[number]['id'];
        for (const a of links) {
          // Each chapter's line: the main line until decisions.chapterContacts gives it its own
          // (tests/components/chapter-contacts.test.ts renders the other values).
          expect(a.getAttribute('href')!.startsWith(`sms:${chapterLine(id).tel}?`)).toBe(true);
          // The message says which chapter it is for.
          expect(smsBody(a)).toContain(chapters.find((c) => c.id === id)!.name);
        }
      }
    }
  });

  it.runIf(decisions.donation.open)('Contact has a line for donation questions and links the Donate page', () => {
    const doc = loadPage('contact.html');
    expect(main('contact.html')).toMatch(/donation/i);
    expect(doc.querySelector('main a[href="/donate.html"]')).not.toBeNull();
  });

  it('Team shows Abhay Agarwal and Jayden Cheng', () => {
    const doc = loadPage('the-team.html');
    for (const id of ['abhay-agarwal', 'jayden-cheng']) {
      const p = people.find((x) => x.id === id)!;
      expect(text(doc.querySelector(`[data-person="${id}"] h3`))).toBe(p.name);
    }
    expect(['Abhay Agarwal', 'Jayden Cheng'].every((n) => main('the-team.html').includes(n))).toBe(true);
  });
});
