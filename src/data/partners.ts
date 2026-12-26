import type { Partner } from './types';

// Leonardo's words (2026-12-23): only the numbers may change (tests/site/leonardos-words.test.ts).
export const partners: Partner[] = [
  {
    id: 'ann-storck',
    name: 'Ann Storck Center',
    place: 'Fort Lauderdale & Pembroke Pines, FL',
    since: '1951',
    description:
      'Founded in 1951, the Ann Storck Center supports children and adults of all abilities across two South Florida campuses, combining special education, therapy, residential care, and adult day training under one roof. Many of the residents we play for don’t get visitors often, so our student musicians create unique programs designed for an interactive environment and come back frequently.',
    url: 'https://www.annstorckcenter.org/',
    logo: '/photos/partners/ann-storck-center-logo.png',
  },
  {
    id: 'imagina',
    name: 'Imagina Children’s Foundation',
    short: 'Imagina',
    place: 'Boca Raton, FL',
    since: '2010',
    description:
      'Imagina Children’s Foundation funds education and the arts for underprivileged children in León, Mexico. They provide early childhood classrooms, two libraries, a technology and robotics center, and a symphonic orchestra and choirs that, altogether, reach roughly 1,275 children every year. OCAPEX performs at Imagina’s own events and has hosted full benefit concerts on their behalf; with this partnership, we have raised more than $13,500 for the children and families they serve.',
    url: 'https://imaginachildrenfoundation.org/',
    logo: '/photos/partners/imagina-childrens-foundation-logo.png',
    givingUrl: 'https://imaginachildrenfoundation.org/',
  },
];
