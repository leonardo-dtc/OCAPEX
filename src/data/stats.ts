import type { Stat } from './types';

// Declared figures are Leonardo's, as of 2026-12-25 (his date).
// `partners25` has no `derivedFrom`: the partners it counts are more than the two in partners.ts.
export const stats: Stat[] = [
  { id: 'performances', label: 'Performances from students', display: '70+', value: 70, asOf: '2026-12-25', derivedFrom: 'performances' },
  { id: 'reached', label: 'Community members reached', display: '3,000+', value: 3000, asOf: '2026-12-25' },
  { id: 'partners25', label: 'Active community partners', display: '25+', value: 25, asOf: '2026-12-25' },
  { id: 'participations', label: 'Student performance participations', display: '300+', value: 300, asOf: '2026-12-25' },
  { id: 'musicians', label: 'Active student musicians, ages 5 through 20', display: '70+', value: 70, asOf: '2026-12-25' },
  { id: 'hours', label: 'Community service hours', display: '2,000+', value: 2000, asOf: '2026-12-25' },
  { id: 'pieces', label: 'Music pieces performed', display: '100+', value: 100, asOf: '2026-12-25' },
  { id: 'raised2026', label: 'raised in 2026', display: '$13,500+', value: 13500, asOf: '2026-08-08', derivedFrom: 'raised2026' },
];
