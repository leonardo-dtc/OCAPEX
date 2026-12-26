/**
 * What the chart says beside each of its three views: by year, by kind of place, on the map. One or
 * two sentences each, every count, venue and date from the data, so a new concert never needs new
 * words. (Until 2026-12-22 the homepage told this in eight steps that scrolled past the chart;
 * Leonardo asked for it shorter. The steps are in git, in src/lib/essay-steps.ts at dd44c1f.)
 */
import type { OcEvent, Venue } from '../data/types';
import { totals } from './chapters';
import { formatDate } from './dates';
import { KIND_LABEL, essayDots } from './essay';
import type { RegionMap } from './map';

export interface EssayNotes {
  year: string[];
  kind: string[];
  map: string[];
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const word = (n: number) => WORDS[n] ?? String(n);
const listAnd = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

export function essayNotes(events: OcEvent[], venues: Venue[], regions: RegionMap[], today: string): EssayNotes {
  const dots = essayDots(events, venues, regions, today);
  const played = dots.filter((d) => d.status === 'played');
  if (!played.length) return { year: [], kind: [], map: [] };

  // By year: the first concert, then the last two years with one.
  const first = played[0];
  const years = [...new Set(played.map((d) => d.year))];
  const last = years.at(-1)!;
  const before = years.at(-2);
  const nIn = (y: number) => played.filter((d) => d.year === y).length;
  const away = played.find((d) => d.region !== 'fl');
  // Leonardo's words (2026-12-23): only the counts, years and first concert may change.
  const awayPart = away && (away.year === last || away.year === before) ? ', including the beginning of the Massachusetts branch' : '';
  const growth = before === undefined ? '' : ` Since then, we've participated in increasingly more events, with ${nIn(before)} in ${before} and ${nIn(last)} in ${last}${awayPart}.`;

  // By kind of place.
  const kinds = [...new Set(dots.map((d) => d.kind))]
    .map((k) => ({ k, list: dots.filter((d) => d.kind === k) }))
    .sort((a, b) => b.list.length - a.list.length);
  const share = kinds[0].list.length / dots.length;
  const part = share >= 0.4 && share <= 0.6 ? 'About half' : share > 0.6 ? 'Most' : `${kinds[0].list.length} of ${dots.length}`;
  const second = kinds[1];
  const secondVenues = second ? [...new Set(second.list.map((d) => d.venue))] : [];

  // On the map. Places are the ones we have played; the side tray also holds dots not played yet.
  const fl = regions.find((r) => r.id === 'south-florida');
  const pins = fl?.pins.slice().sort((a, b) => a.y - b.y) ?? [];
  const { places, states } = totals(events, venues, today);
  const coast = pins.length > 1 ? `, from ${pins[0].venue.city} down to ${pins.at(-1)!.venue.city}${away ? `, and in ${away.city}, Massachusetts` : ''}` : '';
  const tray = [...new Set(dots.filter((d) => !d.pin).map((d) => d.venue))];

  return {
    year: [`We began at ${first.venue} on ${formatDate(first.date)}.${growth}`],
    kind: [
      `${part} of our concerts are in ${KIND_LABEL[kinds[0].k][0].toLowerCase()} communities.${
        second ? ` ${KIND_LABEL[second.k][0]} comes next${secondVenues.length === 1 ? `, and every one of those dots is ${secondVenues[0]}, where we keep going back` : ''}.` : ''
      }`,
    ],
    map: [
      `We have played in ${places} places in ${word(states)} ${states === 1 ? 'state' : 'states'}${coast}.`,
      // Leonardo's sentence from Where we play on Impact; the other two views have a dot for each concert.
      'On the map, each dot is a location, its size dependent on the amount of visits.',
      tray.length ? `${listAnd(tray)} ${tray.length === 1 ? 'has' : 'have'} no mapped location, so ${tray.length === 1 ? 'its dot waits' : 'their dots wait'} at the side.` : '',
    ].filter(Boolean),
  };
}

