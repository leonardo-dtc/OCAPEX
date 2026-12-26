/**
 * Leonardo's words (2026-12-23, with two more lists on 2026-12-25): "Do not change the phrasing of any of these in future updates, only
 * change the numbers." Each text below is his, letter for letter. {n} is a number, a sum or a date,
 * which the site fills in from its data. If a change breaks one of these, change it back; only
 * Leonardo rewrites them.
 */
import { describe, expect, it } from 'vitest';
import { loadPage } from './helpers';

const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
const N = '(?:[$\\d][\\d,]*\\+?|[A-Z][a-z]+ \\d{1,2}, \\d{4}|one|two|three|four|five|six|seven|eight|nine|ten|One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten)';
const pattern = (words: string) => new RegExp(words.split('{n}').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(N));

const TRUST = 'We have played in {n} places in {n} states. {n} of them have hosted us three or more times because our objective is not to just play and leave, but create a community of partnership and trust. Each dot is a location, its size dependent on the amount of visits.';
const FOUNDING = 'The founding chapter, since 2022. Students have performed in {n} places.';
const NEWEST = 'The newest chapter, founded in 2026. Students have performed in {n} places.';
// The Groton chapter's own name, as he approved it in each place (2026-12-25).
const GIVING = 'Notes of Giving (Groton, MA)';
const GIVING_SINCE = 'Notes of Giving, our second chapter, since 2026.';
const NUMBERS = 'The numbers';
const FUNDS = 'OCAPEX only raises money for its partners and charitable causes.';
const DOTS = 'Hover over a dot to see the concert details. Click it to show every visit to the same place.';

const WORDS: Record<string, string[]> = {
  'index.html': [
    'Student musicians bringing music to those who need it the most',
    'We are OCAPEX, a student-led nonprofit whose musicians, ages 5 through 20, have played for seniors, hospitals, and care communities since 2022, now in Florida and Massachusetts.',
    'We interact with those we serve without a script or rehearsal',
    'Older adults living alone or in care communities often face isolation and loneliness, and research in 2025 found that music can help counter both. For the 57 million people living with dementia worldwide, music therapy is linked to lower anxiety and depression, so every time our students visit, we provide company with the concert.',
    'Our performances',
    "Every event we've played in represents one dot.",
    "We began at Grand Villa of Boynton Beach on November 25, 2022. Since then, we've participated in increasingly more events, with {n} in {n} and {n} in {n}, including the beginning of the Massachusetts branch.",
    'See every performance in the Archive',
    DOTS,
    NUMBERS,
    'Our partners',
    'Recurring concerts for residents who rarely get visitors. Our students create unique programs designed for an interactive environment and come back frequently.',
    'We have raised {n} in 2026 across {n} benefit concerts, with livestreams on YouTube to the children in León. Imagina uses the funds for education and the arts for those children in León, Mexico.',
    'This program brought members of every age into one room for free instrumental coaching. Younger members lead as well, through our Junior Team.',
    'Check out every performance, location, and statistic since 2022.',
    'We can bring live student music to your room, in South Florida or near Groton, Massachusetts. Communicate with us by text message: (786) 786-6003. Your community could host our next concert!',
    'Perform, mentor, or help organize. Young musicians of any age or skill level are welcome.',
  ],
  'impact.html': [
    NUMBERS,
    'The figures we declare are as of {n}, as the website is updated by student musicians who are busy with many other events besides only OCAPEX.',
    TRUST,
    FOUNDING,
    NEWEST,
    'The Ann Storck Center and Imagina Children’s Foundation are now standing partners, hosting our students for recurring performances and opening their own events to our ensembles. Through these partnerships, we create a symbiotic relationship that helps both OCAPEX and our partners; our students gain valuable leadership experience from the performances and our audiences partake in the joy of music.',
    FUNDS,
    'Founded in 1951, the Ann Storck Center supports children and adults of all abilities across two South Florida campuses, combining special education, therapy, residential care, and adult day training under one roof. Many of the residents we play for don’t get visitors often, so our student musicians create unique programs designed for an interactive environment and come back frequently.',
    'Imagina Children’s Foundation funds education and the arts for underprivileged children in León, Mexico. They provide early childhood classrooms, two libraries, a technology and robotics center, and a symphonic orchestra and choirs that, altogether, reach roughly {n} children every year. OCAPEX performs at Imagina’s own events and has hosted full benefit concerts on their behalf; with this partnership, we have raised more than {n} for the children and families they serve.',
  ],
  'host-a-visit.html': [
    TRUST, FOUNDING, NEWEST,
    'Student musicians come to your community to perform and interact with the attending residents. Our goal is to meet the needs of your community, so provide details when you text.',
    'Specify your community’s name and the dates that work for you, and we will reply as quickly as possible. Replies can take a few days, especially around exams and school breaks.',
    'Frequently asked questions',
    'See them in the Archive.',
    GIVING_SINCE,
  ],
  'programs.html': [
    'Every OCAPEX program is led by students, in South Florida and Massachusetts. Each one builds leadership and serves the community in a unique way, ensuring mutual benefit.',
    'OCAPEX in new places',
    'Our second chapter, Notes of Giving, opened in Groton, Massachusetts, in 2026, and played its first concert at RiverCourt Residences on {n}.',
    GIVING,
    'live, stay, or gather there.',
    FUNDS,
    'A student who was in the same place three years ago can often explain a bow hold or an awkward shift better than anyone else, because they remember what made it hard for them. This gives a younger musician the opportunity to improve, correct their mistakes, and see what their practice can turn into.',
    'Sessions vary between individual coaching, small sectionals, and full group rehearsal; the relationships established in these events carry on when our younger members join a community performance to exhibit their passion and hard work.',
  ],
  'the-team.html': [
    'OCAPEX is run entirely by students, and these are the musicians who lead it. To see how it began, read Our Story.',
    'Younger members lead in OCAPEX as well, with their own unique roles.',
    GIVING,
    'Outside of music, he runs cross country and coxes for the crew team. He also is a Classics enthusiast and an avid football fan.',
  ],
  'join.html': [
    'Parents are welcome to reach out as well.',
    GIVING_SINCE,
    'How to join',
    'Frequently asked questions',
    'Students run the OCAPEX nonprofit. Meet them on the Team page and read how it began in Our Story.',
    'Text (786) 786-6003. Specify the reason you are reaching out. Please understand that replies can take a few days.',
    'The Archive contains every past event, and Programs explains the ways students participate.',
  ],
  'media-standard.html': [
    'Our photos show the shared moment of music, with residents listening, singing along, and talking with our musicians.',
    'The names of members are not shown or listed anywhere, except leadership and Junior Team members, whose full names appear on the Team page.',
  ],
  'privacy.html': ['If you have questions about this policy, text us at (786) 786-6003.'],
  'our-story.html': [
    'OCAPEX grows from sparse to frequent',
    'A second chapter, Notes of Giving, opens in Groton, Massachusetts',
    'OCAPEX started with a memorable experience, and these sources explain why that moment matters for not just the joy of music, but for the health of those who we serve.',
    'A Monash University study published in the International Journal of Geriatric Psychiatry in October 2025 followed more than 10,800 adults aged 70 and older, none who were initially diagnosed with dementia, for about a decade. Those who listened to music on most days were associated with a 39 percent lower risk of developing dementia than those who never, rarely or only sometimes did.',
    'Anthony Cirillo signals to programs that bring older adults and younger people together through music, such as school choirs performing at senior centers, and describes that they can reduce isolation for older adults while teaching younger people empathy.',
    'Our visits are concerts, not music therapy. We share this research because it describes what we see in our performances; people listen, sing along, connect with one another, and interact with our musicians.',
    'The record behind our story',
    'Every performance can be found in the Archive, and our statistics, locations, and partners are on Impact.',
  ],
  'archive.html': [DOTS, 'Every event', GIVING, 'each dot is a location, its size dependent on the amount of visits.'],
};

// What he took out stays out.
const GONE: Record<string, RegExp[]> = {
  'index.html': [
    /It started with one visit/i, /still happen in one/i, /nobody rehearses/i, /years in one chart/i, /dashed dots? (is|are)/i,
    /a note on the/i, /how it adds up/i, /our concerts there/i, /our performances for them/i, /square instead of a dot/i, /no sound/i,
    /three ways in/i, /\bas of\b/i,
  ],
  'impact.html': [/pirates of the caribbean/i, /a note on the/i, /how it adds up/i, /as of September/i, /as of August/i, /before the Groton chapter/i, /has no mapped location/i, /the record, counted/i, /check it yourself/i, /behind the numbers/i, /not for itself/i],
  'host-a-visit.html': [/has no mapped location/i, /front row sits/i, /activity directors ask/i, /choose it above/i, /build each program around the room/i],
  'our-story.html': [/our first concert,/i, /with a few more of us/i, /calendar filled/i, /just words on a page/i, /in one room in 2022/i, /observational/i, /see the record/i],
  'archive.html': [/no mapped location/i, /newest first/i, /point at a dot/i, /not a concert/i, /every performance$/i, /first session/i],
  'programs.html': [/instrument library/i, /no sound/i, /who it is for/i, /where it runs/i, /first session/i, /not for itself/i, /the reasoning is simple/i],
  'join.html': [/depends on where you live/i, /questions parents ask/i, /see the ways to join/i],
  'media-standard.html': [/how we photograph/i, /see who we are/i],
  'privacy.html': [/orangechamber@/i],
};

describe('Leonardo’s words, letter for letter; only the numbers move', () => {
  for (const [file, list] of Object.entries(WORDS)) {
    const main = loadPage(file).querySelector('main');
    const said = text(main);
    it.each(list)(`${file}: %s`, (words) => expect(said).toMatch(pattern(words)));
  }

  it('links the livestreams on YouTube', () => {
    const a = [...loadPage('index.html').querySelectorAll('[data-partner="imagina"] a')].find((x) => text(x) === 'livestreams on YouTube');
    expect(a?.getAttribute('href')).toBe('https://www.youtube.com/@OCApex/streams');
  });

  it('heads the Archive’s list with two words', () => {
    expect(text(loadPage('archive.html').getElementById('list-title'))).toBe('Every event');
  });

  it.each(Object.entries(GONE))('%s: what he took out stays out', (file, gone) => {
    const said = text(loadPage(file).querySelector('main'));
    for (const g of gone) expect(said).not.toMatch(g);
  });
});
