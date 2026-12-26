export type EventType = 'community' | 'holiday' | 'benefit' | 'partnership' | 'festival' | 'mentorship';
export type VenueType =
  | 'senior-living'
  | 'memory-care'
  | 'hospital'
  | 'rehab'
  | 'disability-care'
  | 'community'
  | 'festival'
  | 'church'
  | 'university'
  /** A video call: a remote mentorship session. */
  | 'online';
export type ChapterId = 'south-florida' | 'groton';
export type StateCode = 'FL' | 'MA';
export type PartnerId = 'ann-storck' | 'imagina';

export interface OcEvent {
  id: string;
  title: string;
  /** Strict ISO 'YYYY-MM-DD'. */
  date: string;
  time?: string;
  venueId: string;
  /** The kind of place, when the concert was in a part of the venue of another kind (Sunscape's assisted living). */
  kind?: VenueType;
  type: EventType;
  status: 'confirmed' | 'tentative';
  /** Absent means derived from the venue's state (see chapterOf). */
  chapter?: ChapterId;
  partnerId?: PartnerId;
  featured?: boolean;
  note?: string;
  raised?: number;
  livestream?: boolean;
  /** Students from OCAPEX@Health gave their health tips at this concert. */
  health?: true;
}

export interface Venue {
  id: string;
  name: string;
  city: string;
  state: StateCode;
  address?: string;
  venueType: VenueType;
  lat?: number;
  lng?: number;
  /** The name or city is a stand-in until the real one is known; `npm run test:launch` lists it. */
  placeholder?: true;
}

export interface Chapter {
  id: ChapterId;
  /** Where it is: "Groton, Massachusetts". */
  name: string;
  /** What the chapter calls itself, if it has its own name: "Notes of Giving". */
  title?: string;
  state: StateCode;
  since: string;
}

export interface Partner {
  id: PartnerId;
  name: string;
  /** How the name begins, for its tab on a phone. */
  short?: string;
  place: string;
  since: string;
  description: string;
  url: string;
  logo: string;
  givingUrl?: string;
}

export interface Stat {
  id: string;
  label: string;
  display: string;
  value: number;
  asOf: string;
  derivedFrom?: 'performances' | 'venues' | 'partners' | 'raised2026';
}

export interface Milestone {
  /** Either 'YYYY' (year only) or a full ISO 'YYYY-MM-DD'. */
  date: string;
  title: string;
  detail?: string;
  eventId?: string;
  /**
   * Came after the first performance on record (OCAPEX was founded after it): the timeline lists
   * it just after that concert, still showing its own date.
   */
  after?: 'first-performance';
}

/** The parts of the Team page: a chapter's leaders, its Junior Team, and its OCAPEX@Health students. */
export type TeamGroup = 'leadership' | 'junior' | 'health';

/** Someone's place on a chapter's team: a person in `people` under a role of this chapter's, or a name kept off the page until there is a bio and a photo. */
export interface TeamSeat {
  id: string;
  chapter: ChapterId;
  /** A Junior Team belongs to a chapter, and so do its OCAPEX@Health students; a chapter need not have either. */
  group: TeamGroup;
  role: string;
  name: string;
  /** The id in `people`, once there is a bio and a photo to show. */
  person?: string;
}

export interface Person {
  id: string;
  name: string;
  role: string;
  group: TeamGroup;
  /** The chapter whose panel shows them on the Team page; South Florida when left out. */
  chapter?: ChapterId;
  school: string;
  bio: string;
  photo: string;
  photoAlt: string;
  awards?: string[];
  /** Long-form story, one string per paragraph. */
  story?: string[];
}
