const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Today's date as YYYY-MM-DD: SITE_TODAY if set, else the current date in America/New_York. */
export function siteToday(): string {
  const fixed = process.env.SITE_TODAY;
  if (fixed) return fixed;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** 'YYYY-MM-DD' becomes "November 25, 2022", in no-break spaces so it stays on one line; a bare 'YYYY' is returned as is. */
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${MONTHS[Number(m[2]) - 1]}\u00a0${Number(m[3])},\u00a0${m[1]}`;
}

/** 'YYYY-MM-DD' becomes "Nov 25", in a no-break space: a row under its year. */
export function shortMonthDay(iso: string): string {
  const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error(`Not a full date: ${iso}`);
  return `${MONTHS[Number(m[1]) - 1].slice(0, 3)}\u00a0${Number(m[2])}`;
}

/** Accepts 'YYYY' or 'YYYY-MM-DD'. */
export function yearOf(iso: string): number {
  return Number(iso.slice(0, 4));
}
