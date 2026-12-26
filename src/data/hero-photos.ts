/**
 * The homepage hero's strip of photos, in order: the handshake first, then a performance, then time
 * with residents, and so on by turns (Leonardo, 2026-12-22, who chose the photos). Each names its
 * event, so the caption's place and date come from events.ts and venues.ts and can't drift from the
 * Archive.
 */
export interface HeroPhoto {
  /** Path under src/assets/photos/: in that event's list in photos.json, or in home/. */
  file: string;
  /** Event id in events.ts. */
  event?: string;
  /** Venue id in venues.ts, for a photo from a concert that isn't in events.ts yet, and its day, YYYY-MM-DD. */
  venue?: string;
  date?: string;
  shows: 'residents' | 'performance';
  alt: string;
  /** Which part a photo keeps where it is trimmed (a wide one to 6:5, a narrow one to 3:4). Default the middle. */
  focus?: 'center-left' | 'low';
}

export const heroPhotos: HeroPhoto[] = [
  {
    file: 'gallery/aston-gardens-at-parkland-commons-concert-2/6.jpg',
    event: 'ev-aston-gardens-at-parkland-commons-concert-june-15-2026',
    shows: 'residents',
    alt: 'A student violinist shakes hands with a smiling, seated resident after a concert.',
  },
  {
    file: 'gallery/rivercourt-residences-concert/6.jpg',
    event: 'ev-rivercourt-residences-concert-november-1-2026',
    shows: 'performance',
    alt: 'Residents, seen from behind in their chairs, listen to two student violinists beside a grand piano.',
    focus: 'center-left',
  },
  {
    file: 'gallery/the-arbor-at-delray-concert/4.jpg',
    event: 'ev-the-arbor-at-delray-concert-july-25-2026',
    shows: 'residents',
    alt: 'A young girl in a white dress holds out her hand to a seated resident, a grand piano behind them.',
  },
  {
    file: 'home/sound-of-giving-gifts.jpg',
    event: 'ev-imagina-childrens-foundation-sound-of-giving-full-benefit-concert-august-8-2026',
    shows: 'performance',
    alt: 'On stage at the benefit concert, a woman hands something to two young musicians while others hold flowers behind them.',
  },
  {
    file: 'gallery/aston-gardens-at-parkland-commons-christmas-concert/18.jpg',
    event: 'ev-aston-gardens-at-parkland-commons-christmas-concert-december-23-2025',
    shows: 'residents',
    alt: 'Two residents holding cards and wrapped flowers talk with a student after the Christmas concert.',
  },
  {
    file: 'home/cura-living-quartet.jpg',
    event: 'ev-cura-living-at-boca-raton-concert-june-6-2026',
    shows: 'performance',
    alt: 'Four student string players perform at the front of a room full of residents.',
  },
  {
    // The Archive's photo 7 of this concert, from the larger file Leonardo sent.
    file: 'home/covenant-village-talk.jpg',
    event: 'ev-covenant-village-center-senior-facility-memorial-day-concert-may-25-2026',
    shows: 'residents',
    alt: 'Young musicians in white shirts gather around two residents to talk, a grand piano on the stage behind them.',
  },
  {
    file: 'home/arbor-pianist.jpg',
    event: 'ev-the-arbor-at-delray-concert-november-28-2026',
    shows: 'performance',
    alt: 'A boy in a black vest and bow tie plays a grand piano, with rows of residents watching.',
    focus: 'low',
  },
];
