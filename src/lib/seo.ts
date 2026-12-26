import { decisions } from '../data/decisions';
import { LEGAL_NAME, SOCIALS } from '../data/site';
import type { OcEvent, Venue } from '../data/types';
import { upcoming } from './archive';
import { CARE_KINDS, kindOf } from './essay';

export const SITE = 'https://ocapex.com';

export function organizationLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'NGO',
    name: 'OCAPEX',
    legalName: LEGAL_NAME,
    url: SITE,
    logo: `${SITE}/logo.png`,
    description:
      'A student-led nonprofit bringing live music to seniors, hospitals and care communities in South Florida and Massachusetts.',
    foundingDate: '2022',
    nonprofitStatus: 'https://schema.org/Nonprofit501c3',
    taxID: decisions.ein,
    areaServed: ['South Florida', 'Massachusetts'],
    sameAs: Object.values(SOCIALS),
  };
}

/**
 * One schema.org Event per confirmed upcoming event the public can come to. Tentative events are never
 * listed, nor are concerts in care communities, which are for the people who live there.
 */
export function eventsLd(events: OcEvent[], venues: Venue[], today: string): Record<string, unknown>[] {
  return upcoming(events, today)
    .filter((e) => e.status === 'confirmed')
    .filter((e) => {
      const venue = venues.find((v) => v.id === e.venueId);
      return !venue || !CARE_KINDS.has(kindOf(e, venue));
    })
    .map((e) => {
      const venue = venues.find((v) => v.id === e.venueId);
      return {
        '@context': 'https://schema.org',
        '@type': 'Event',
        name: e.title,
        startDate: e.time ? `${e.date}T${e.time}` : e.date,
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        organizer: { '@type': 'NGO', name: 'OCAPEX', url: SITE },
        ...(venue && {
          location: {
            '@type': 'Place',
            name: venue.name,
            address: venue.address ?? `${venue.city}, ${venue.state}`,
          },
        }),
      };
    });
}

/** JSON for an application/ld+json block. `<` is escaped so no string can close the script tag. */
export function serializeLd(ld: unknown): string {
  return JSON.stringify(ld).replace(/</g, '\\u003c');
}
