import type { Decisions } from '../data/decisions';

/** What the QR code encodes. GitHub Pages serves donate.html at /donate. */
export const DONATE_URL = 'https://ocapex.com/donate';
/** The address printed beside the QR code. */
export const DONATE_SHORT = 'ocapex.com/donate';
/** Shown while decisions.donation.amounts is null (the launch gate lists them). */
export const PLACEHOLDER_AMOUNTS = [25, 50, 100, 250];

export const MIN_AMOUNT = 1;
export const MAX_AMOUNT = 100000;

export function donationAmounts(d: Decisions): number[] {
  return d.donation.amounts ?? PLACEHOLDER_AMOUNTS;
}

/** Whole or cents dollars from 1 to 100,000 ("50", "12.50", "$1,000"), else null. */
export function parseAmount(input: string): number | null {
  const t = input.trim().replace(/^\$/, '').replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const n = Number(t);
  return n >= MIN_AMOUNT && n <= MAX_AMOUNT ? n : null;
}

/** 50 -> "$50", 12.5 -> "$12.50", 1000 -> "$1,000". */
export function formatAmount(n: number): string {
  const opts = Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  return `$${n.toLocaleString('en-US', opts)}`;
}

/** What Give shows while decisions.donation.processorUrl is null. Exact wording, never reworded. */
export const GIVE_NOTICE = "Online giving isn't connected yet. Text us at (786) 786-6003 to give.";
