import type { OcEvent, Venue } from '../data/types';
import { yearOf } from './dates';

const newestFirst = (a: OcEvent, b: OcEvent) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

export function pastConfirmed(events: OcEvent[], today: string): OcEvent[] {
  return events.filter((e) => e.status === 'confirmed' && e.date < today).sort(newestFirst);
}

/** Past confirmed events that are performances (a mentorship session is not one). */
export function performances(events: OcEvent[], today: string): OcEvent[] {
  return pastConfirmed(events, today).filter((e) => e.type !== 'mentorship');
}

export function upcoming(events: OcEvent[], today: string): OcEvent[] {
  return events.filter((e) => e.date >= today).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** The next concert on the calendar, confirmed or planned; a mentorship session is not a concert. */
export function nextConcert(events: OcEvent[], today: string): OcEvent | undefined {
  return upcoming(events, today).find((e) => e.type !== 'mentorship');
}

/** The newest past confirmed events, mentorship sessions included. */
export function latest(events: OcEvent[], today: string, n = 2): OcEvent[] {
  return pastConfirmed(events, today).slice(0, n);
}

export function groupByYear(events: OcEvent[]): { year: number; events: OcEvent[] }[] {
  const map = new Map<number, OcEvent[]>();
  for (const e of [...events].sort(newestFirst)) {
    const y = yearOf(e.date);
    if (!map.has(y)) map.set(y, []);
    map.get(y)!.push(e);
  }
  return [...map.entries()].sort((a, b) => b[0] - a[0]).map(([year, evs]) => ({ year, events: evs }));
}

/** "Venue, City", or just the venue when its name already ends with the city. */
export function venuePlace(venue: Pick<Venue, 'name' | 'city'>): string {
  return venue.name.endsWith(venue.city) ? venue.name : `${venue.name}, ${venue.city}`;
}

/** The street address with city and state, without a ZIP code; city and state alone when it isn't known. */
export function venueAddress(venue: Venue): string {
  return venue.address?.replace(/ \d{5}$/, '') ?? `${venue.city}, ${venue.state}`;
}

/**
 * What goes beside an event's title: the address. The title nearly always names the place already
 * ("Sunscape Boca Raton Concert"), so the name comes first only when it doesn't (a benefit concert, a
 * mentorship session), and never when it is a stand-in or already what the address begins with (a
 * place known only by its street, a session held online).
 */
export function eventAddress(event: Pick<OcEvent, 'title'>, venue: Venue): string {
  const address = venueAddress(venue);
  const named = venue.placeholder || address.startsWith(venue.name) || event.title.toLowerCase().includes(venue.name.toLowerCase());
  return named ? address : `${venue.name}, ${address}`;
}

/** One line under an event's title: "Venue, City, $8,500+ raised, livestreamed to León". */
export function eventMeta(event: OcEvent, venue: Venue | undefined): string {
  const parts: string[] = [];
  if (venue) parts.push(venuePlace(venue));
  if (event.raised) parts.push(`$${event.raised.toLocaleString('en-US')}+ raised`);
  if (event.livestream) parts.push('livestreamed to León');
  const line = parts.join(', ');
  return line.charAt(0).toUpperCase() + line.slice(1);
}
