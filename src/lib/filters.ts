import type { ChapterId } from '../data/types';

/** The Archive's filters. A filter that is absent shows everything (all chapters, all years, ...). */
export interface ArchiveFilters { chapter?: ChapterId; year?: string; type?: string; partner?: string; venue?: string }

export interface KnownFilterValues { chapters: string[]; years: string[]; types: string[]; partners: string[]; venues: string[] }

export interface FilterableEntry { chapter: string; year: string; type: string; partner: string; venue: string }

/** Each filter's query key and the list of values it accepts, in the order the form shows them. */
const KEYS: [keyof ArchiveFilters, keyof KnownFilterValues][] = [
  ['chapter', 'chapters'], ['year', 'years'], ['type', 'types'], ['partner', 'partners'], ['venue', 'venues'],
];

/** Reads a query string. Unknown keys and unknown values are dropped, so stale links show everything. */
export function parseFilters(search: string, known: KnownFilterValues): ArchiveFilters {
  const params = new URLSearchParams(search);
  const out: Record<string, string> = {};
  for (const [key, list] of KEYS) {
    const v = params.get(key);
    if (v && known[list].includes(v)) out[key] = v;
  }
  return out as ArchiveFilters;
}

export function matches(entry: FilterableEntry, f: ArchiveFilters): boolean {
  return KEYS.every(([key]) => !f[key] || entry[key] === f[key]);
}

export function toSearch(f: ArchiveFilters): string {
  const params = new URLSearchParams();
  for (const [key] of KEYS) if (f[key]) params.set(key, f[key]!);
  const s = params.toString();
  return s ? `?${s}` : '';
}

/** The live count under the filters: performances only, in Leonardo's words ("X performances shown"). */
export function countText(shown: number): string {
  return `${shown} ${shown === 1 ? 'performance' : 'performances'} shown`;
}
