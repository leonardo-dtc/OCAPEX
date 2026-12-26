import { describe, expect, it } from 'vitest';
import { decisions } from '../../src/data/decisions';
import { events } from '../../src/data/events';
import { people, teamSeats } from '../../src/data/people';
import { venues } from '../../src/data/venues';
import { join as joinFacts, visit as visitFacts } from '../../src/data/visit';
import { chapterLines } from '../../src/lib/chapters';
import { placePanels } from '../../src/lib/map';
import { siteToday } from '../../src/lib/dates';
import { EMAILS, PHONE_DISPLAY } from '../../src/data/site';
import { chapters } from '../../src/data/chapters';
import oldSite from '../fixtures/old-site.json';
import { listHtml, loadPage } from './helpers';

const today = siteToday();
const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
const plain = (s: string) => s.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
const current = (doc: Document) => doc.querySelector('header.site-header nav a[aria-current="page"]')?.getAttribute('href');
const smsBody = (a: Element) => decodeURIComponent((a.getAttribute('href') ?? '').split('body=')[1] ?? '');

describe('programs', () => {
  const doc = loadPage('programs.html');

  it('has the five sections, each reached from the list at the top', () => {
    expect(doc.getElementById('mentorship')).not.toBeNull();
    expect(doc.getElementById('chapters')).not.toBeNull();
    expect(doc.querySelectorAll('section.program').length).toBe(5);
    expect(text(doc.querySelector('h1'))).toBe('Five ways students use music to serve');
    const links = [...doc.querySelectorAll('.programs-list a')].map((a) => a.getAttribute('href')!.slice(1));
    expect(links).toEqual([...doc.querySelectorAll('section.program')].map((s) => s.id));
  });

  it('explains OCAPEX@Health, with its clip and a print from each other visit, and names no one', () => {
    const health = doc.getElementById('health')!;
    expect(text(health)).toContain('Pre-med and STEM students, who also perform, prepare health tips and share them with residents while the musicians get ready to play.');
    expect(text(health)).toContain('not medical advice');
    expect([...health.querySelectorAll('figcaption')].map(text)).toEqual([
      'The Barclay at Boynton Beach. December 22, 2026.',
      'The Arbor at Delray, Delray Beach. November 28, 2026.',
      'Aston Gardens at Parkland Commons, Parkland. December 23, 2026.',
    ]);
    const v = health.querySelector('video')!;
    expect(v.hasAttribute('controls')).toBe(true);
    expect(v.hasAttribute('autoplay')).toBe(false);
    expect([...health.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual(['/join.html', '/the-team.html#health']);
    for (const p of people) expect(text(health), p.name).not.toContain(p.name);
  });

  it('is the Programs tab', () => expect(current(doc)).toBe('/programs.html'));

  it('names both chapters in #chapters and the second one\'s first concert, and nothing unconfirmed about it', () => {
    const ch = text(doc.getElementById('chapters'));
    expect([...doc.querySelectorAll('#chapters [data-chapter]')].map((li) => li.getAttribute('data-chapter'))).toEqual(chapters.map((c) => c.id));
    expect(ch).toContain('Our second chapter, Notes of Giving, opened in Groton, Massachusetts, in 2026, and played its first concert at RiverCourt Residences on November 1, 2026.');
    expect(ch).toContain('Notes of Giving (Groton, MA)');
    expect(ch).not.toMatch(/Notes for Giving|school year/i);
  });

  it('links Start a chapter to Join', () => {
    const a = [...doc.querySelectorAll('#chapters a')].find((x) => /start a chapter/i.test(text(x)));
    expect(a?.getAttribute('href')).toBe('/join.html');
  });

  it('says nothing of an Instrument Library: Leonardo scrapped it (2026-12-25)', () => {
    expect(text(doc.body)).not.toMatch(/instrument library/i);
  });

  it('shows the first-session video with controls and no autoplay', () => {
    const v = doc.querySelector('#mentorship video');
    expect(v).not.toBeNull();
    expect(v!.hasAttribute('controls')).toBe(true);
    expect(v!.hasAttribute('autoplay')).toBe(false);
    expect(v!.getAttribute('src')).toMatch(/\.mp4$/);
  });

  it('captions the clip with its place and date, like the other prints, and leaves the photos to the Archive', () => {
    expect(text(doc.querySelector('#mentorship figure:has(video) figcaption'))).toBe('Taft Street Baptist Church, Pembroke Pines. August 22, 2026.');
    expect(doc.querySelectorAll('.photo-thumb').length).toBe(0);
  });

  it('carries the mentorship copy from mentorship.html', () => {
    const first = oldSite.mentorshipFirstParagraph;
    expect(plain(text(doc.getElementById('mentorship')))).toContain(plain(first));
  });
});

describe('team', () => {
  const doc = loadPage('the-team.html');
  const cards = [...doc.querySelectorAll('.person-card')];
  const group = (g: string) => people.filter((p) => p.group === g);

  it('is the Team tab', () => expect(current(doc)).toBe('/the-team.html'));

  it('has the leadership and junior cards in data order', () => {
    const lead = [...doc.querySelectorAll('#leadership [data-chapter="south-florida"] .person-card')].map((c) => c.getAttribute('data-person'));
    const jr = [...doc.querySelectorAll('#junior [data-chapter="south-florida"] .person-card')].map((c) => c.getAttribute('data-person'));
    expect(lead).toEqual(group('leadership').filter((p) => (p.chapter ?? 'south-florida') === 'south-florida').map((p) => p.id));
    expect(jr).toEqual(group('junior').map((p) => p.id));
    const health = [...doc.querySelectorAll('#health [data-chapter="south-florida"] .person-card')].map((c) => c.getAttribute('data-person'));
    expect(health).toEqual(['willis-hongyuan-liu', 'zachary-qian-liu']);
    const titles = [...doc.querySelectorAll('#health .person-card__role')].map(text);
    expect(titles).toEqual(['Program Founder and Director', 'Program Co-Director']);
    // One more card for each seat beside the person's own group and chapter.
    const both = teamSeats.filter((s) => people.some((p) => p.id === s.person && (p.group !== s.group || (p.chapter ?? 'south-florida') !== s.chapter)));
    expect(cards.length).toBe(people.length + both.length);
  });

  it('shows every name, role and bio', () => {
    for (const p of people) {
      const card = doc.querySelector(`[data-person="${p.id}"]`)!;
      expect(text(card)).toContain(p.name);
      expect(text(card)).toContain(p.role);
      expect(plain(text(card))).toContain(plain(p.bio));
    }
  });

  it('has no email addresses but the two at the foot of every page', () => {
    expect(doc.querySelectorAll('main a[href^="mailto:"]').length).toBe(0);
  });

  it('renders no empty school', () => {
    for (const p of people.filter((x) => !x.school)) {
      expect(doc.querySelector(`[data-person="${p.id}"] .person-card__school`)).toBeNull();
    }
  });

  it("holds Abhay's longer profile whole in his card, with no story link", () => {
    const abhay = people.find((p) => p.id === 'abhay-agarwal')!;
    const card = doc.querySelector('[data-person="abhay-agarwal"]')!;
    expect(card.querySelector('a[href*="our-story"]')).toBeNull();
    for (const p of abhay.story ?? []) expect(plain(text(card.querySelector('[data-detail]')))).toContain(plain(p));
  });

  it('has a tab per chapter, South Florida first', () => {
    expect([...doc.querySelectorAll('#leadership [role="tab"]')].map(text)).toEqual(['South Florida', 'Notes of Giving (Groton, MA)']);
    const panels = [...doc.querySelectorAll('#leadership [role="tabpanel"]')];
    expect(panels.map((p) => p.getAttribute('data-chapter'))).toEqual(['south-florida', 'groton']);
  });

  it('shows a chapter’s Junior Team with its leaders; Massachusetts has none (Leonardo, 2026-12-23)', () => {
    const teams = [...doc.querySelectorAll('#junior [data-with]')];
    expect(teams.map((t) => text(t.querySelector('h2')))).toEqual(['South Florida Junior Team']);
    for (const t of teams) expect(doc.getElementById(t.getAttribute('data-with')!)?.getAttribute('role')).toBe('tabpanel');
    expect([...teams[0].querySelectorAll('h3')].map(text)).toEqual(['Andrew Chen', 'Zibo Nie', 'Jayden Cheng']);
  });

  it('shows the Massachusetts team, and only those with a bio and a photo', () => {
    const ma = doc.querySelector('#leadership [data-chapter="groton"]')!;
    const seats = [...ma.querySelectorAll('[data-seat]')];
    expect(seats.map((s) => `${text(s.querySelector('h3'))}, ${text(s.querySelector('.person-card__role'))}`)).toEqual([
      'Leonardo Carvalho, Chapter Head',
      'Aaron duFrend, Board Member',
    ]);
    for (const s of seats) expect(s.querySelector('img'), text(s.querySelector('h3'))).not.toBeNull();
    // The others wait in teamSeats until Leonardo sends their bios and photos.
    for (const s of teamSeats.filter((t) => !t.person)) expect(text(doc.body), s.name).not.toContain(s.name);
    expect(text(ma)).not.toMatch(/to be (introduced|confirmed)/);
  });

  it('gives everyone an id of their own, Leonardo being on both teams', () => {
    const ids = [...doc.querySelectorAll('[id]')].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('links Leo to his story and lists his awards', () => {
    const leo = people.find((p) => p.id === 'leonardo-carvalho')!;
    const card = doc.querySelector('[data-person="leonardo-carvalho"]')!;
    expect(card.querySelector('a[href="/our-story.html#leo"]')).not.toBeNull();
    for (const a of leo.awards ?? []) expect(plain(text(card))).toContain(plain(a));
    expect(doc.querySelectorAll('dialog, [data-modal-target]').length).toBe(0);
  });
});

describe('host a visit', () => {
  const doc = loadPage('host-a-visit.html');

  it('has no current nav tab', () => expect(current(doc)).toBeUndefined());

  it('marks the Host a Visit header button current (M11)', () => {
    expect(doc.querySelector('header.site-header a.cta')?.getAttribute('aria-current')).toBe('page');
    expect(doc.querySelectorAll('header.site-header [aria-current="page"]').length).toBe(1);
  });

  it('puts the places heading above the map, not in its caption (M10)', () => {
    const places = doc.getElementById('places')!;
    const h2 = places.querySelector('h2#places-title')!;
    const map = places.querySelector('.places')!;
    expect(text(h2)).toBe('Places that have hosted us');
    expect(h2.closest('figcaption')).toBeNull();
    expect(h2.compareDocumentPosition(map) & 4).toBeTruthy(); // the map follows the heading
  });

  it('books by text with a prefilled body about the community and dates', () => {
    const a = doc.querySelector('main a[href^="sms:+17867866003"]')!;
    expect(a).not.toBeNull();
    const body = smsBody(a);
    expect(body).toMatch(/host a visit/i);
    expect(body).toMatch(/community/i);
    expect(body).toMatch(/dates/i);
  });

  it('lists every place with a listed performance, by chapter, each linking to it in the Archive', () => {
    const places = doc.getElementById('places')!;
    for (const panel of placePanels(events, venues, today)) {
      for (const { venue } of panel.places) {
        expect(places.querySelector(`[data-chapter-list] [data-venue="${venue.id}"] a[href="/archive.html?venue=${venue.id}#list"]`), venue.id).not.toBeNull();
      }
    }
    expect(text(places)).toContain('RiverCourt Residences');
  });

  it('shows the places map with both regions, the second labelled Massachusetts', () => {
    const labels = [...doc.querySelectorAll('#places [data-region] .places__label')].map(text);
    expect(labels).toEqual(['South Florida', 'Massachusetts']);
  });

  it('answers whether you play outside South Florida', () => {
    expect(text(doc.getElementById('faq'))).toContain('Our second chapter is in Groton, Massachusetts, and played its first concert at RiverCourt Residences on November 1, 2026.');
  });

  it('renders no fact whose value is null', () => {
    const dts = doc.querySelectorAll('main dt').length;
    expect(dts).toBe(Object.entries(visitFacts).filter(([k, v]) => k !== 'quote' && v !== null).length);
    for (const dd of doc.querySelectorAll('main dd')) expect(text(dd)).not.toBe('');
    expect(doc.body.textContent).not.toMatch(/\bnull\b|undefined/);
  });

  it('shows the activity director quote only when there is one', () => {
    expect(doc.querySelectorAll('main .quote').length).toBe(visitFacts.quote ? 1 : 0);
  });
});

describe('join', () => {
  const doc = loadPage('join.html');

  it('has no current nav tab', () => expect(current(doc)).toBeUndefined());

  it('marks both Join header links current (M11)', () => {
    expect(doc.querySelector('header.site-header a.join')?.getAttribute('aria-current')).toBe('page');
    expect(doc.querySelector('header.site-header a.join-menu')?.getAttribute('aria-current')).toBe('page');
    expect(doc.querySelector('header.site-header a.cta')?.hasAttribute('aria-current')).toBe(false);
  });

  it('offers each chapter its ways in, and a chapter anywhere else, each with its own prefilled text', () => {
    const paths = [...doc.querySelectorAll('[data-path]')];
    const where = (p: Element) => p.closest('[data-chapter]')?.getAttribute('data-chapter') ?? 'anywhere';
    expect(paths.map((p) => `${where(p)}:${p.getAttribute('data-path')}`)).toEqual([
      'south-florida:perform', 'south-florida:get-a-mentor', 'south-florida:become-a-mentor', 'south-florida:health', 'groton:perform', 'anywhere:start-a-chapter',
    ]);
    const bodies = paths.map((p) => {
      const a = p.querySelector('a[href^="sms:+"]');
      expect(a, p.getAttribute('data-path')).not.toBeNull();
      return smsBody(a!);
    });
    expect(new Set(bodies).size).toBe(paths.length);
    for (const b of bodies) expect(b.length).toBeGreaterThan(10);
  });

  it("describes Groton's way in without claiming a regular programme: its first concert is the only one on record", () => {
    const groton = doc.querySelector('[data-chapter="groton"]');
    expect(text(groton?.querySelector('[data-path="perform"] p'))).toBe('Play with other student musicians in our chapter around Groton, Massachusetts.');
    expect(text(groton)).toContain('Its first concert was at RiverCourt Residences on November 1, 2026.');
    expect(text(groton)).not.toMatch(/community concerts/i);
  });

  it('offers mentorship under South Florida only', () => {
    expect(text(doc.querySelector('[data-chapter="south-florida"]'))).toMatch(/mentor/i);
    expect(text(doc.querySelector('[data-chapter="groton"]'))).not.toMatch(/mentor/i);
  });

  it('renders no fact whose value is null', () => {
    const given = Object.values(joinFacts).filter((v) => v !== null).length;
    expect(doc.querySelectorAll('main dt').length).toBe(given);
    expect(doc.body.textContent).not.toMatch(/\bnull\b|undefined/);
  });
});

describe('media and dignity standard', () => {
  const doc = loadPage('media-standard.html');
  const body = plain(text(doc.getElementById('main-content')));

  it('publishes the four statements from the spec', () => {
    expect(body).toContain('We play with people, not at them.');
    expect(body).toContain('Our photos show the shared moment of music, with residents listening, singing along, and talking with our musicians.');
    expect(body).toContain("We don't name the residents or patients we play for.");
    expect(body).toContain('The names of members are not shown or listed anywhere, except leadership and Junior Team members, whose full names appear on the Team page.');
    expect(body).toContain(`Removal requests: anyone can ask for a photo to be removed by texting ${PHONE_DISPLAY}, and we remove it promptly.`);
  });

  it('has no current nav tab', () => expect(current(doc)).toBeUndefined());
});

describe('the foot of every page', () => {
  it.each(listHtml().filter((f) => loadPage(f).querySelector('footer.site-footer')))('%s gives the number and both email addresses', (file) => {
    const foot = loadPage(file).querySelector('footer.site-footer')!;
    expect(foot.querySelector('a[href^="sms:+17867866003"]')).not.toBeNull();
    expect([...foot.querySelectorAll('a[href^="mailto:"]')].map((a) => [a.getAttribute('href'), text(a)])).toEqual(EMAILS.map((e) => [`mailto:${e}`, e]));
  });
});

describe('contact', () => {
  const doc = loadPage('contact.html');

  it('has the sms link, the reply-time note and links to Host a Visit and Join', () => {
    expect(doc.querySelector('main a[href^="sms:+17867866003"]')).not.toBeNull();
    expect(doc.querySelector('main a[href="/host-a-visit.html"]')).not.toBeNull();
    expect(doc.querySelector('main a[href="/join.html"]')).not.toBeNull();
    expect(plain(text(doc.querySelector('main')))).toContain('replies can take a few days');
  });

  it.runIf(decisions.donation.open)('has a line for donation questions that links the Donate page', () => {
    const line = [...doc.querySelectorAll('main li')].find((li) => /donation/.test(text(li)));
    expect(line?.querySelector('a[href="/donate.html"]')).not.toBeNull();
  });

  it('gives both email addresses, each its own link', () => {
    const mail = [...doc.querySelectorAll('main a[href^="mailto:"]')];
    expect(mail.map((a) => a.getAttribute('href'))).toEqual(EMAILS.map((e) => `mailto:${e}`));
    expect(mail.map(text)).toEqual([...EMAILS]);
  });

  it('carries the heading and opening paragraph from contact.html', () => {
    const p = plain(oldSite.contactOpeningParagraph);
    expect(plain(text(doc.querySelector('main')))).toContain(p);
  });
});

describe('privacy', () => {
  const doc = loadPage('privacy.html');
  const body = plain(text(doc.querySelector('main')));

  it('carries over the old policy, and says what a text or an email gives us', () => {
    for (const h of ['This website doesn’t collect personal information', 'When you text or email us', 'What does happen', 'Links to other sites', 'Questions']) {
      expect(body).toContain(plain(h));
    }
    expect(body).toContain('This site has no sign-up forms, contact forms, or tracking analytics.');
    expect(body).toContain('GitHub Pages');
    // Questions go to the phone since 2026-12-25; the addresses are on Contact and in the footer.
    expect(doc.querySelector('main a[href^="sms:+17867866003"]')).not.toBeNull();
    expect(doc.querySelector('main a[href^="mailto:"]')).toBeNull();
  });

  it('no longer describes the retired flyer pop-up or Network for Good link', () => {
    expect(body).not.toMatch(/flyer/i);
    expect(body).not.toMatch(/Network for Good/i);
  });
});

describe('Copy number, for readers on a computer', () => {
  it.each([['host-a-visit.html', 2], ['join.html', 1], ['contact.html', 1]])('%s has it beside the text links', (file, n) => {
    const doc = loadPage(file);
    const rows = [...doc.querySelectorAll('.copy__row')];
    const lines = chapterLines();
    expect(rows.length).toBe(n * lines.length);
    rows.forEach((row, i) => {
      const btn = row.querySelector('button')!;
      expect(btn.dataset.copy).toBe(lines[i % lines.length].display);
      // Hidden until the script knows that the browser can copy.
      expect(btn.hasAttribute('hidden')).toBe(true);
      expect(text(btn)).toMatch(/^Copy number/);
      expect(row.querySelector('[role="status"]')).not.toBeNull();
    });
  });
});

describe('the photo viewer knows each photo’s size before it loads', () => {
  it('on every thumbnail in the Archive', () => {
    const thumbs = [...loadPage('archive.html').querySelectorAll<HTMLElement>('.photo-thumb')];
    expect(thumbs.length).toBeGreaterThan(100);
    for (const t of thumbs) {
      const img = t.querySelector('img')!;
      const ratio = Number(t.dataset.width) / Number(t.dataset.height);
      expect(ratio, t.dataset.full).toBeCloseTo(Number(img.getAttribute('width')) / Number(img.getAttribute('height')), 1);
    }
  });
});
