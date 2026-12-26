import type { OcEvent, Partner, Stat } from '../data/types';
import { pastConfirmed, performances } from './archive';

export type ResolvedStat = Stat & { derivedCount?: number };

export function resolveStats(stats: Stat[], events: OcEvent[], partners: Partner[], today: string): ResolvedStat[] {
  const past = pastConfirmed(events, today);
  return stats.map((s): ResolvedStat => {
    switch (s.derivedFrom) {
      case 'performances':
        return { ...s, derivedCount: performances(events, today).length };
      case 'venues':
        return { ...s, derivedCount: new Set(past.map((e) => e.venueId)).size };
      case 'partners':
        return { ...s, derivedCount: partners.length };
      case 'raised2026': {
        const sum = past.filter((e) => e.date.startsWith('2026')).reduce((t, e) => t + (e.raised ?? 0), 0);
        return { ...s, value: sum, display: `$${sum.toLocaleString('en-US')}+`, derivedCount: sum };
      }
      default:
        return { ...s };
    }
  });
}

export function statById(list: ResolvedStat[], id: string): ResolvedStat {
  const s = list.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown stat id: ${id}`);
  return s;
}

/** The number for a sentence that says "over N": at exactly 70 the display is "70+", but only "over 60" is true. */
export const overValue = (s: ResolvedStat): number => (s.derivedCount === s.value ? s.value - 10 ** (String(s.value).length - 1) : s.value);

/**
 * Declared values must never be below what the data itself proves. "50+" still holds at 54; it is out of
 * date once the Archive lists 60, the next round number.
 */
const holds = (s: ResolvedStat): boolean =>
  s.display.endsWith('+') ? s.derivedCount! < s.value + 10 ** (String(s.value).length - 1) : s.derivedCount! <= s.value;
export function statErrors(list: ResolvedStat[]): string[] {
  return list
    .filter((s) => s.derivedCount !== undefined && !holds(s))
    .map((s) => `stat ${s.id}: declared ${s.value} is below derived count ${s.derivedCount}`);
}
