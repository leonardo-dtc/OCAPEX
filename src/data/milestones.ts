import type { Milestone } from './types';

// Timeline items that are not themselves events. The Our Story timeline merges these with
// events (first performance, Imagina 15th Anniversary, 2026 concerts, first mentorship session).
// `date` is either 'YYYY' (year only) or a full ISO 'YYYY-MM-DD'.
export const milestones: Milestone[] = [
  {
    date: '2022',
    title: 'OCAPEX founded',
    // From the old index.html "Who we are" copy; person-first wording (spec section 10).
    detail: 'A small group of student performers began visiting a senior living community.',
    // OCAPEX was founded after the first performance (Leonardo, 2026-11-30).
    after: 'first-performance',
  },
  {
    date: '2025',
    title: 'OCAPEX grows from sparse to frequent',
    detail: '19 listed performances, including cultural festivals.',
  },
  {
    date: '2026-11-01',
    title: 'A second chapter, Notes of Giving, opens in Groton, Massachusetts',
    detail: 'First concert: RiverCourt Residences, November 1, 2026.',
    eventId: 'ev-rivercourt-residences-concert-november-1-2026',
  },
];
