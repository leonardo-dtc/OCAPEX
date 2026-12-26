import { chapters } from '../data/chapters';
import { decisions, type Decisions } from '../data/decisions';
import { PHONE, PHONE_DISPLAY, smsHref } from '../data/site';
import type { Chapter, ChapterId, OcEvent, Venue } from '../data/types';
import { performances } from './archive';

/** The chapter an event belongs to: the one it names, else the chapter of its venue's state. */
export function chapterOf(event: OcEvent, venues: Venue[]): ChapterId {
  if (event.chapter) return event.chapter;
  const state = venues.find((v) => v.id === event.venueId)?.state;
  return chapters.find((c) => c.state === state)?.id ?? 'south-florida';
}

const WHERE: Record<ChapterId, string> = { 'south-florida': 'in South Florida', groton: 'around Groton, Massachusetts' };

/** Where someone is, as it reads in a sentence: "in South Florida", "around Groton, Massachusetts". */
export function chapterWhere(id: ChapterId): string {
  return WHERE[id];
}

/**
 * A chapter in a list or on a tab: "South Florida", "Notes of Giving (Groton, MA)". Its own name
 * always comes with its town, so readers know where it is. Leonardo's wording (2026-12-25).
 */
export function chapterLabel({ name, title, state }: Chapter): string {
  return title ? `${title} (${name.split(', ')[0]}, ${state})` : name;
}

/** "The founding chapter, since 2022." or "Notes of Giving, our second chapter, since 2026.", in order of opening. */
export function chapterSince(id: ChapterId): string {
  const LATER = ['second', 'third', 'fourth'];
  const order = [...chapters].sort((a, b) => a.since.localeCompare(b.since));
  const i = order.findIndex((c) => c.id === id);
  const { since, title } = order[i];
  if (i === 0) return `The founding chapter, since ${since}.`;
  return `${title ? `${title}, our` : 'Our'} ${LATER[i - 1] ?? `number ${i + 1}`} chapter, since ${since}.`;
}

export interface TextLine {
  /** For the sms: link, as PHONE: "+17867866003". */
  tel: string;
  /** As people read it, as PHONE_DISPLAY: "(786) 786-6003". */
  display: string;
}

/**
 * The text line that answers a chapter's visit and join requests (spec section 9): its own number
 * from decisions.chapterContacts, else the main line. null, {} and a missing chapter all mean the
 * main line. A number is written as the main line is, "(978) 555-0123"; a value that is not a US
 * phone number fails the build.
 */
export function chapterLine(id: ChapterId, contacts: Decisions['chapterContacts'] = decisions.chapterContacts): TextLine {
  const raw = contacts?.[id];
  if (raw === undefined) return { tel: PHONE, display: PHONE_DISPLAY };
  const digits = raw.replace(/\D/g, '');
  const ten = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  if (!/^[\d\s().+-]+$/.test(raw) || !/^[2-9]\d{2}[2-9]\d{6}$/.test(ten)) {
    throw new Error(`src/data/decisions.ts: chapterContacts.${id} must be a phone number written like "(786) 786-6003", not "${raw}".`);
  }
  return { tel: `+1${ten}`, display: `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}` };
}

/** A text message to the chapter's line, its first line written. */
export function chapterSmsHref(id: ChapterId, body: string, contacts: Decisions['chapterContacts'] = decisions.chapterContacts): string {
  return smsHref(body, chapterLine(id, contacts).tel);
}

export interface ChapterTextLine extends TextLine {
  /** Where the line is for, "in South Florida", once the chapters' lines differ; absent while they share one. */
  where?: string;
}

/**
 * The numbers to text, to print and link each: one line while every chapter shares it, else one per
 * chapter with where it is for. chapterLinesText is the same list as a sentence.
 */
export function chapterLines(contacts: Decisions['chapterContacts'] = decisions.chapterContacts): ChapterTextLine[] {
  const lines = chapters.map((c) => ({ id: c.id, line: chapterLine(c.id, contacts) }));
  if (lines.every((l) => l.line.tel === lines[0].line.tel)) return [lines[0].line];
  return lines.map((l) => ({ ...l.line, where: chapterWhere(l.id) }));
}

/**
 * The number to text, for a sentence: "(786) 786-6003" while both chapters share the main line, else
 * "(786) 786-6003 in South Florida, or (978) 555-0123 around Groton, Massachusetts".
 */
export function chapterLinesText(contacts: Decisions['chapterContacts'] = decisions.chapterContacts): string {
  return chapterLines(contacts).map((l) => (l.where ? `${l.display} ${l.where}` : l.display)).join(', or ');
}

/** A chapter's first listed performance and where it was, if it has played. */
export function firstPerformance(id: ChapterId, events: OcEvent[], venues: Venue[], today: string): { event: OcEvent; venue: Venue } | undefined {
  // performances() runs newest first, so the chapter's first is its last.
  const event = performances(events, today).filter((e) => chapterOf(e, venues) === id).at(-1);
  const venue = event && venues.find((v) => v.id === event.venueId);
  return event && venue ? { event, venue } : undefined;
}

export interface ChapterCount { performances: number; places: number }

/**
 * Listed performances (past, confirmed, not mentorship) and the distinct venues they were at,
 * per chapter. "Places" is the same definition placeMap uses.
 */
export function chapterCounts(events: OcEvent[], venues: Venue[], today: string): Record<ChapterId, ChapterCount> {
  const out = {} as Record<ChapterId, ChapterCount>;
  for (const c of chapters) {
    const mine = performances(events, today).filter((e) => chapterOf(e, venues) === c.id);
    out[c.id] = { performances: mine.length, places: new Set(mine.map((e) => e.venueId)).size };
  }
  return out;
}

export function totals(events: OcEvent[], venues: Venue[], today: string): { performances: number; places: number; states: number } {
  const past = performances(events, today);
  const placeIds = new Set(past.map((e) => e.venueId));
  const states = new Set(venues.filter((v) => placeIds.has(v.id)).map((v) => v.state));
  return { performances: past.length, places: placeIds.size, states: states.size };
}
