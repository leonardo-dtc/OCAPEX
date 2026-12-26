import type { OcEvent, TeamSeat, Venue } from '../data/types';

export interface LaunchInput {
  events: OcEvent[];
  venues: Venue[];
  decisions: object;
  visit: object;
  join: object;
  today: string;
  teamSeats?: TeamSeat[];
}

// Decisions with their own wording below, not the generic "still pending" line.
const OWN_WORDING = new Set(['donation', 'chapterContacts']);

const nulls = (prefix: string, obj: object, skip = new Set<string>()): string[] =>
  Object.entries(obj).filter(([k, v]) => v === null && !skip.has(k)).map(([k]) => `${prefix}.${k} is still pending (null)`);

export function launchIssues({ events, venues, decisions, visit, join, today, teamSeats = [] }: LaunchInput): string[] {
  const issues: string[] = [];
  for (const e of events) {
    if (e.status === 'tentative' && e.date < today) issues.push(`event ${e.id} is past but still tentative`);
  }
  for (const v of venues) {
    if (v.placeholder) issues.push(`venue ${v.id} has a placeholder name or city ("${v.name}", ${v.city})`);
  }
  issues.push(...nulls('decisions', decisions, OWN_WORDING), ...nulls('visit', visit), ...nulls('join', join));
  const { donation, chapterContacts } = decisions as { donation?: { open: boolean; processorUrl: string | null; amounts: number[] | null }; chapterContacts?: object | null };
  if (donation?.open && donation.processorUrl === null) issues.push('Donation: no payment processor (decisions.donation.processorUrl).');
  if (donation?.open && donation.amounts === null) issues.push('Donation: amounts not confirmed (decisions.donation.amounts).');
  if (chapterContacts === null) issues.push('Chapters: Massachusetts contact for visits and joining not confirmed (decisions.chapterContacts).');
  for (const s of teamSeats) if (!s.person) issues.push(`Team: ${s.name} (${s.role}, ${s.chapter}) has no bio or photo yet (src/data/people.ts, teamSeats).`);
  return issues;
}
