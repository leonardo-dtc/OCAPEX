import { decisions } from './decisions';

/** The name the nonprofit is registered under with the IRS, for anyone looking it up. */
export const LEGAL_NAME = 'Orange Chamber Apex Inc.';

export const PHONE = '+17867866003';
export const PHONE_DISPLAY = '(786) 786-6003';

/** Where to write: on the Contact page and at the foot of every page, for now (Leonardo, 2026-12-26). */
export const EMAILS = ['leonardo.dtc2009@gmail.com', 'helian.he@yahoo.com'] as const;

/**
 * `sms:+17867866003`, or with a pre-filled message: `sms:+17867866003?&body=<encoded>`. `to` is
 * another line in the same form as PHONE (a chapter's own number).
 */
export function smsHref(body?: string, to: string = PHONE): string {
  return body ? `sms:${to}?&body=${encodeURIComponent(body)}` : `sms:${to}`;
}

export const SOCIALS = {
  instagram: 'https://www.instagram.com/oca_o8/',
  facebook: 'https://www.facebook.com/lian.he.5074',
  youtube: 'https://www.youtube.com/@OCApex',
  tiktok: 'https://www.tiktok.com/@ocapexensemble',
} as const;

/** Every livestreamed concert: the channel's Live tab. */
export const LIVESTREAMS = 'https://www.youtube.com/@OCApex/streams';

export const NAV = [
  { label: 'Home', href: '/' },
  { label: 'Our Story', href: '/our-story.html' },
  { label: 'Impact', href: '/impact.html' },
  { label: 'Archive', href: '/archive.html' },
  { label: 'Programs', href: '/programs.html' },
  { label: 'Team', href: '/the-team.html' },
] as const;

/** Every live page path, used by the sitemap. Redirect stubs are not listed. */
export const PAGES: readonly string[] = [
  '/',
  '/our-story.html',
  '/impact.html',
  '/archive.html',
  '/programs.html',
  '/the-team.html',
  '/host-a-visit.html',
  '/join.html',
  '/contact.html',
  ...(decisions.donation.open ? ['/donate.html'] : []),
  '/media-standard.html',
  '/privacy.html',
];
