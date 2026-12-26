/**
 * The essay chart's data and layouts (spec section 5.5). One dot per performance and per upcoming or
 * tentative event (a mentorship session is not a concert, so it never becomes a dot), and three
 * pure layouts of the same dots: by year, by kind of place, and on the three-panel map.
 *
 * Safe for the browser: it imports types only from map.ts (the outlines and pins are projected at
 * build time by regionMaps and passed in), so src/scripts/essay.ts can run these layouts on resize.
 */
import type { ChapterId, OcEvent, StateCode, Venue, VenueType } from '../data/types';
import { venuePlace } from './archive';
import { chapterOf } from './chapters';
import { formatDate } from './dates';
import type { RegionMap } from './map';

export type DotStatus = 'played' | 'maybe' | 'next';
export type Region = 'fl' | 'ma';

export interface EssayDot {
  /** Index in date order, oldest first. */
  i: number;
  id: string;
  date: string;
  year: number;
  title: string;
  venue: string;
  venueId: string;
  city: string;
  state: StateCode;
  kind: VenueType;
  /** A care community (varnish) rather than a public stage (rosin). */
  care: boolean;
  /** played: confirmed and past. maybe: still to be confirmed. next: on the calendar. */
  status: DotStatus;
  region: Region;
  /** The pin in its region's own map box, or null when the place has no mapped location. */
  pin: { x: number; y: number } | null;
  /**
   * The essay step that brings the dot in (stepOf): 1 the first year, 2 the quiet years, 3 the year
   * that fills in, 4 the last year and anything planned after it, 5 the second state.
   */
  k: number;
}

/**
 * The years the homepage essay's steps are written for (their texts are in essay-steps.ts, which
 * fails the build when a concert is played in any other year). Change the two together.
 */
export const ESSAY_YEARS = { first: 2022, quiet: [2023, 2024], fills: 2025, last: 2026 } as const;

/**
 * The step that brings a dot in, from ESSAY_YEARS. A dot after the last year can only be planned or
 * still to be confirmed (a played one stops the build), so it rides with the last year's step: the
 * ring for the next concert arrives with the step that names it.
 */
export function stepOf(year: number, region: Region): number {
  const { first, quiet, fills, last } = ESSAY_YEARS;
  if (year > last) return 4;
  if (region !== 'fl') return 5;
  return year <= first ? 1 : (quiet as readonly number[]).includes(year) ? 2 : year === fills ? 3 : 4;
}

export const CARE_KINDS: ReadonlySet<VenueType> = new Set(['senior-living', 'memory-care', 'hospital', 'rehab', 'disability-care']);

/** The kind of place a concert was in: the event's own when it names one, else its venue's. */
export const kindOf = (event: OcEvent, venue: Venue): VenueType => event.kind ?? venue.venueType;

/** Each kind of place: [wide label, narrow label]. */
export const KIND_LABEL: Record<VenueType, [string, string]> = {
  'senior-living': ['Senior living', 'Senior living'],
  'memory-care': ['Memory care', 'Memory care'],
  hospital: ['Hospital', 'Hospital'],
  'disability-care': ['Disability care', 'Disability care'],
  rehab: ['Rehab and nursing', 'Rehab'],
  festival: ['Festival', 'Festival'],
  community: ['Community event', 'Community'],
  church: ['Church', 'Church'],
  university: ['University', 'University'],
  online: ['Online', 'Online'],
};

/** The kinds of place a venue's concerts were in, most often first, as a phrase: "Senior living and memory care". */
export function kindsText(kinds: VenueType[]): string {
  return kinds.map((k, i) => (i ? KIND_LABEL[k][0].toLowerCase() : KIND_LABEL[k][0])).join(' and ');
}

/** The kinds in a list of concerts, most often first; equal ones in KIND_LABEL's order, so every page says them alike. */
export function kindsIn(all: { kind: VenueType }[]): VenueType[] {
  const n = new Map<VenueType, number>();
  for (const { kind } of all) n.set(kind, (n.get(kind) ?? 0) + 1);
  const order = Object.keys(KIND_LABEL);
  return [...n].sort((a, b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0])).map(([k]) => k);
}

const STATE_NAME: Record<StateCode, string> = { FL: 'Florida', MA: 'Massachusetts' };
const REGION_OF: Record<ChapterId, Region> = { 'south-florida': 'fl', groton: 'ma' };

/**
 * venuePlace with the state spelled out outside Florida: "RiverCourt Residences, Groton,
 * Massachusetts", and "Sunscape Boca Raton" for a name that already ends with its city.
 */
export function placeLine(d: Pick<EssayDot, 'venue' | 'city' | 'state'>): string {
  return `${venuePlace({ name: d.venue, city: d.city })}${d.state === 'FL' ? '' : `, ${STATE_NAME[d.state]}`}`;
}

/** "Hollywood, Florida": a city as a sentence names it where nothing around it says the state. */
export function cityState(v: Pick<EssayDot, 'city' | 'state'>): string {
  return `${v.city}, ${STATE_NAME[v.state]}`;
}

export function statusText(d: Pick<EssayDot, 'status'>): string {
  return d.status === 'next' ? 'planned' : d.status === 'maybe' ? 'still to be confirmed' : '';
}

/*
 * What a dot says, wherever it is drawn: the chart, the partner rows and the Archive's list share
 * these, so a dot means the same thing on every page.
 */

/** A dot's mark: a care community (varnish), a public stage (rosin), dashed for still to be confirmed, a ring for next. */
export type DotMark = 'is-care' | 'is-stage' | 'is-maybe' | 'is-next';

export function dotMark(d: Pick<EssayDot, 'status' | 'care'>): DotMark {
  return d.status === 'next' ? 'is-next' : d.status === 'maybe' ? 'is-maybe' : d.care ? 'is-care' : 'is-stage';
}

/** The same mark as a static sample (legends, lists): the .dot variants in global.css. */
export const MARK_SAMPLE: Record<DotMark, string> = {
  'is-care': 'dot',
  'is-stage': 'dot dot--stage',
  'is-maybe': 'dot dot--hollow',
  'is-next': 'dot dot--ring',
};

export interface YearCount { played: number; maybe: number; next: number }

/**
 * The count over a year's column, in the legend's words: "18 concerts", or "25 played, 3 to be
 * confirmed, 1 next" while some of its dots are dashed (still to be confirmed) or a ring (our next
 * concert). A phone has room for the sum only: "25 + 4".
 */
export function yearCountText({ played, maybe, next }: YearCount, narrow: boolean): string {
  const rest = maybe + next;
  if (narrow) return rest ? (played ? `${played} + ${rest}` : `+${rest}`) : String(played);
  if (!rest) return played === 1 ? '1 concert' : `${played} concerts`;
  return [played ? `${played} played` : '', maybe ? `${maybe} to be confirmed` : '', next ? `${next} next` : ''].filter(Boolean).join(', ');
}

/** "Senior living", or "Disability care, planned" for a dot not played yet. */
export function dotNote(d: Pick<EssayDot, 'kind' | 'status'>): string {
  return [KIND_LABEL[d.kind][0], statusText(d)].filter(Boolean).join(', ');
}

/** The dot's accessible name: "November 1, 2026: RiverCourt Residences Concert. RiverCourt Residences, Groton, Massachusetts. Senior living." */
export function dotLabel(d: Pick<EssayDot, 'date' | 'title' | 'venue' | 'city' | 'state' | 'kind' | 'status'>): string {
  return `${formatDate(d.date)}: ${d.title}. ${placeLine(d)}. ${dotNote(d)}.`;
}

export interface PlaceGroup {
  /** The dot that stands for the place on the map: its last concert played, else its first planned one. */
  lead: number;
  /** Every dot of the place, by index. */
  all: number[];
  /** Concerts played there. */
  visits: number;
}

/** The dots by place, for the map view, where a place is one dot. */
export function placeGroups(dots: Pick<EssayDot, 'i' | 'venue' | 'status'>[]): PlaceGroup[] {
  const by = new Map<string, Pick<EssayDot, 'i' | 'venue' | 'status'>[]>();
  for (const d of dots) by.set(d.venue, [...(by.get(d.venue) ?? []), d]);
  return [...by.values()].map((list) => {
    const played = list.filter((d) => d.status === 'played');
    return { lead: (played.at(-1) ?? list[0]).i, all: list.map((d) => d.i), visits: played.length };
  });
}

/** What a place's dot says on the map, as the Impact map says it: "12 visits", the place, its city and its kinds. */
export function placeSays(all: Pick<EssayDot, 'venue' | 'city' | 'state' | 'kind' | 'status'>[]): { when: string; title: string; place: string; note: string; label: string } {
  const visits = all.filter((d) => d.status === 'played').length;
  const rest = all.length - visits;
  const when = [visits ? `${visits} ${visits === 1 ? 'visit' : 'visits'}` : '', rest ? `${rest} not yet played` : ''].filter(Boolean).join(', ');
  const kinds = kindsText(kindsIn(all));
  const place = cityState(all[0]);
  return { when, title: all[0].venue, place, note: kinds.toLowerCase(), label: `${all[0].venue}, ${place}. ${kinds}. ${when}.` };
}

/**
 * The dots, oldest first. `regions` comes from regionMaps (build time); `chapterOf` decides the
 * region, so a dot is in Massachusetts exactly when its event belongs to the Groton chapter.
 */
export function essayDots(events: OcEvent[], venues: Venue[], regions: RegionMap[], today: string): EssayDot[] {
  const pins = new Map<string, { x: number; y: number }>();
  for (const r of regions) for (const p of r.pins) pins.set(p.venue.id, { x: p.x, y: p.y });
  const list = events
    .filter((e) => e.type !== 'mentorship')
    .slice()
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1));
  return list.map((e, i) => {
    const v = venues.find((x) => x.id === e.venueId);
    if (!v) throw new Error(`essayDots: unknown venue ${e.venueId} for ${e.id}`);
    const year = Number(e.date.slice(0, 4));
    const region = REGION_OF[chapterOf(e, venues)];
    const k = stepOf(year, region);
    const status: DotStatus = e.date >= today ? 'next' : e.status === 'confirmed' ? 'played' : 'maybe';
    return {
      i, id: e.id, date: e.date, year, title: e.title, venue: v.name, venueId: v.id, city: v.city, state: v.state,
      kind: kindOf(e, v), care: CARE_KINDS.has(kindOf(e, v)), status, region, pin: pins.get(v.id) ?? null, k,
    };
  });
}

/* ------------------------------------------------------------------ layouts */

/** What the layouts read from a dot (the browser gets only these, plus what it shows). */
export type LayoutDot = Pick<EssayDot, 'i' | 'year' | 'kind' | 'region' | 'pin' | 'venue' | 'status'>;

export interface Box { w: number; h: number }
/** A dot's centre and radius, in stage pixels. */
export interface Placed { x: number; y: number; r: number }
export interface Rect { x: number; y: number; w: number; h: number }

export interface Column { year: number; x0: number; x1: number; cx: number; baseY: number; topY: number; count: number }
export interface YearLayout {
  /** Distance between dot centres; a dot is 0.8 of it across. */
  pitch: number;
  dots: Placed[];
  columns: Column[];
  /** Where the note for the second state sits, beside its dot, and where its leader line starts. */
  note: { x: number; y: number; fromX: number } | null;
  narrow: boolean;
}

const DOT = 0.8;
const isNarrow = (box: Box) => box.w < 520;

/**
 * By year: a column per year, filled bottom up in date order. Room is kept at the right for the second-state
 * note. Within a row of four, the second state's dots stand last, so the note's line never crosses another dot.
 */
export function layoutYear(dots: LayoutDot[], box: Box): YearLayout {
  const narrow = isNarrow(box);
  const years = [...new Set(dots.map((d) => d.year))].sort((a, b) => a - b);
  const lists = years.map((y) => dots.filter((d) => d.year === y));
  const away = dots.find((d) => d.region !== 'fl');
  // On a phone the columns are narrow and tall; the fullest year keeps four across (the latest of
  // two equal ones), so a few planned dots in a new year never squeeze it into a tall, thin column.
  const fullest = lists.reduce((best, l, i) => (l.length >= lists[best].length ? i : best), 0);
  const nPer = lists.map((l, i) =>
    narrow ? (l.length <= 2 ? 1 : i !== fullest ? 2 : 4) : l.length <= 1 ? 1 : l.length <= 2 ? 2 : 4,
  );
  const gapU = narrow ? 0.75 : 1.15;
  const noteW = away ? (narrow ? 96 : 160) : 0;
  // "2 concerts" is wider than the two dots of 2022 under it.
  const leftPad = narrow ? 4 : 20;
  const units = nPer.reduce((a, b) => a + b, 0) + gapU * (years.length - 1);
  const rows = Math.max(1, ...lists.map((l, i) => Math.ceil(l.length / nPer[i])));
  const topPad = 40;
  const botPad = narrow ? 34 : 48;
  const pitch = Math.max(4, Math.min((box.w - noteW - leftPad - 4) / units, (box.h - topPad - botPad) / rows, 60));
  const r = (pitch * DOT) / 2;
  const blockH = rows * pitch;
  const baseY = Math.min(box.h - botPad, Math.max(topPad + blockH, (box.h + blockH) / 2 - 6));
  const out: Placed[] = [];
  const columns: Column[] = [];
  let note: YearLayout['note'] = null;
  let x = Math.max(leftPad, (box.w - noteW - units * pitch) / 2);
  lists.forEach((list, yi) => {
    const n = nPer[yi];
    const inRows = list.map((d, j) => ({ d, row: Math.floor(j / n) }))
      .sort((a, b) => a.row - b.row || Number(a.d.region !== 'fl') - Number(b.d.region !== 'fl'));
    inRows.forEach(({ d }, j) => {
      out[d.i] = { x: x + ((j % n) + 0.5) * pitch, y: baseY - (Math.floor(j / n) + 0.5) * pitch, r };
    });
    const colRows = Math.ceil(list.length / n);
    columns.push({ year: years[yi], x0: x, x1: x + n * pitch, cx: x + (n * pitch) / 2, baseY, topY: baseY - colRows * pitch, count: list.length });
    if (away && list.includes(away)) {
      const row = inRows.find((o) => o.d === away)!.row;
      const at = out[inRows.filter((o) => o.row === row).at(-1)!.d.i];
      note = { x: x + n * pitch + (narrow ? 14 : 28), y: at.y, fromX: at.x + r + 3 };
    }
    x += (n + gapU) * pitch;
  });
  return { pitch, dots: out, columns, note, narrow };
}

export interface Row { kind: VenueType; care: boolean; y0: number; y1: number; cy: number; count: number; countX: number; countY: number }
export interface KindLayout { pitch: number; labelX: number; dots: Placed[]; rows: Row[]; narrow: boolean }

/** By kind of place: one row per kind in use, care communities first, then by number of dots. */
export function layoutKind(dots: LayoutDot[], box: Box, maxPitch = 50): KindLayout {
  const narrow = isNarrow(box);
  const kinds = [...new Set(dots.map((d) => d.kind))];
  const groups = kinds
    .map((kind) => ({ kind, care: CARE_KINDS.has(kind), list: dots.filter((d) => d.kind === kind) }))
    .sort((a, b) => Number(b.care) - Number(a.care) || b.list.length - a.list.length);
  // Room for the longest label, "Rehab and nursing", at its largest size.
  const labelX = narrow ? 104 : 166;
  const rightPad = narrow ? 30 : 28;
  let pk = Math.min(maxPitch, 50);
  let perRow = 1;
  let blockH = 0;
  for (; pk > 6; pk -= 0.5) {
    perRow = Math.max(1, Math.floor((box.w - labelX - rightPad) / pk));
    const lines = groups.reduce((a, g) => a + Math.ceil(g.list.length / perRow), 0);
    blockH = lines * pk + (groups.length - 1) * pk * 0.32;
    if (blockH <= box.h - 16) break;
  }
  const r = (pk * DOT) / 2;
  const out: Placed[] = [];
  const rows: Row[] = [];
  let y = (box.h - blockH) / 2;
  for (const g of groups) {
    const lines = Math.ceil(g.list.length / perRow);
    g.list.forEach((d, j) => {
      out[d.i] = { x: labelX + ((j % perRow) + 0.5) * pk, y: y + (Math.floor(j / perRow) + 0.5) * pk, r };
    });
    rows.push({
      kind: g.kind, care: g.care, y0: y, y1: y + lines * pk, cy: y + pk / 2, count: g.list.length,
      countX: labelX + (((g.list.length - 1) % perRow) + 1) * pk + 6, countY: y + (lines - 0.5) * pk,
    });
    y += lines * pk + pk * 0.32;
  }
  return { pitch: pk, labelX, dots: out, rows, narrow };
}

/**
 * The map's three panels (spec section 5.5): the South Florida coast, Delray Beach and Boca Raton
 * enlarged (most dots land there, and at the coast's scale they would pile up), and Massachusetts.
 * Coordinates are in each region's own map box, as regionMaps projects them.
 */
export interface MapGeometry {
  fl: { w: number; h: number; paths: string[] };
  ma: { w: number; h: number; paths: string[] };
  /** The part of the South Florida box drawn in the main panel: the coast with every pin. */
  crop: Rect;
  /** The part drawn again, larger, in the enlarged panel. */
  enlarge: Rect;
}

/** Delray Beach and Boca Raton, in the South Florida map's box. */
export const ENLARGE: Rect = { x: 316, y: 155, w: 56, h: 52 };

export function mapGeometry(regions: RegionMap[]): MapGeometry {
  const fl = regions.find((r) => r.id === 'south-florida');
  const ma = regions.find((r) => r.id === 'massachusetts');
  if (!fl || !ma) throw new Error('mapGeometry: needs the South Florida and Massachusetts regions');
  // The coast with every pin and the enlarged box, plus room inland for the dots with no location.
  const xs = [...fl.pins.map((p) => p.x), ENLARGE.x, ENLARGE.x + ENLARGE.w];
  const ys = [...fl.pins.map((p) => p.y), ENLARGE.y, ENLARGE.y + ENLARGE.h];
  const x0 = Math.min(...xs) - 90, x1 = Math.max(...xs) + 21;
  const y0 = Math.min(...ys) - 22, y1 = Math.max(...ys) + 20;
  return {
    fl: { w: fl.width, h: fl.height, paths: fl.paths },
    ma: { w: ma.width, h: ma.height, paths: ma.paths },
    crop: { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) },
    enlarge: ENLARGE,
  };
}

export interface MapLayout {
  /** Every dot, those of one place on the same spot at the same size. */
  dots: Placed[];
  /** How wide the dot of a place with one visit is. */
  dot: number;
  main: Rect;
  inset: Rect;
  ma: Rect;
  /** The enlarged area, outlined on the main panel. */
  frame: Rect;
  /** Where the dots with no mapped location wait, in the main panel. */
  tray: { x: number; y: number } | null;
  /** A point of a region's map box, in stage pixels (the enlarged panel for Delray and Boca). */
  at: (region: Region, x: number, y: number) => [number, number];
  narrow: boolean;
}

const inRect = (r: Rect, x: number, y: number) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/**
 * On the map a place is one dot (Leonardo, 2026-12-25), its area in proportion to its visits. Each goes to
 * its pin in its panel, then they nudge apart so every place stays visible.
 */
export function layoutMap(dots: LayoutDot[], box: Box, geo: MapGeometry): MapLayout {
  const narrow = isNarrow(box);
  const { crop: VB, enlarge: BX } = geo;
  const top = narrow ? 16 : 22;
  const availH = box.h - top - 4;
  const sc = Math.min(availH / VB.h, (box.w * (narrow ? 0.34 : 0.36)) / VB.w);
  const mw = VB.w * sc, mh = VB.h * sc, mx = 0, my = top + (availH - mh) / 2;
  const gap = box.w * (narrow ? 0.05 : 0.07);
  const rightW = box.w - mw - gap;
  const maRatio = geo.ma.h / geo.ma.w;
  const between = narrow ? 34 : 46;
  // The enlarged panel and the Massachusetts panel share the right-hand column.
  const si = Math.min((rightW * (narrow ? 1 : 0.86)) / BX.w, (availH - between) / (BX.h + BX.w * maRatio * 1.04));
  const iw = BX.w * si, ih = BX.h * si;
  const aw = Math.min(rightW, iw * 1.04), ah = aw * maRatio, sa = aw / geo.ma.w;
  const colH = ih + between + ah;
  const ix = mw + gap, iy = top + Math.max(0, (availH - colH) / 2);
  const ax = ix, ay = iy + ih + between;
  const main = { x: mx, y: my, w: mw, h: mh };
  const inset = { x: ix, y: iy, w: iw, h: ih };
  const ma = { x: ax, y: ay, w: aw, h: ah };
  const fx = mx + (BX.x - VB.x) * sc;
  const frame = { x: fx, y: my + (BX.y - VB.y) * sc, w: Math.min(BX.w * sc, mx + mw - fx), h: BX.h * sc };

  const at = (region: Region, x: number, y: number): [number, number] =>
    region === 'ma' ? [ax + x * sa, ay + y * sa]
      : inRect(BX, x, y) ? [ix + (x - BX.x) * si, iy + (y - BX.y) * si]
        : [mx + (x - VB.x) * sc, my + (y - VB.y) * sc];

  const dm = Math.min(12, Math.max(7.5, si * 2.4));
  const groups = placeGroups(dots);
  const radius = (visits: number) => (dm / 2) * Math.sqrt(Math.max(1, visits));
  const off = groups.filter((g) => !dots[g.lead].pin);
  // Clear of the names of the coast's two ends, at the top and bottom left; a phone doesn't write them.
  const tray = off.length ? { x: mx + dm, y: my + (narrow ? 0.9 : 0.3) * mh } : null;
  const nodes = groups.map((g, i) => {
    const d = dots[g.lead];
    const [tx, ty] = d.pin ? at(d.region, d.pin.x, d.pin.y) : [tray!.x + off.indexOf(g) * dm * 2, tray!.y];
    const a = i * 2.39996;
    return { tx, ty, x: tx + Math.cos(a) * 2, y: ty + Math.sin(a) * 2, r: radius(g.visits) };
  });
  const collide = () => {
    let worst = 0;
    for (let a = 0; a < nodes.length; a++)
      for (let b = a + 1; b < nodes.length; b++) {
        const A = nodes[a], B = nodes[b];
        const min = A.r + B.r + 1.5;
        let dx = B.x - A.x, dy = B.y - A.y, dist = Math.hypot(dx, dy);
        if (dist >= min) continue;
        if (dist < 0.01) { dx = 0.01; dy = 0; dist = 0.01; }
        worst = Math.max(worst, min - dist);
        const push = (min - dist) / 2 / dist;
        A.x -= dx * push; A.y -= dy * push; B.x += dx * push; B.y += dy * push;
      }
    return worst;
  };
  const keepIn = () => nodes.forEach((n) => {
    n.x = Math.min(box.w - n.r, Math.max(n.r, n.x));
    n.y = Math.min(box.h - n.r, Math.max(n.r, n.y));
  });
  for (let it = 0; it < 180; it++) {
    collide();
    nodes.forEach((n) => { n.x += (n.tx - n.x) * 0.07; n.y += (n.ty - n.y) * 0.07; });
  }
  // Then only push apart, until no dot sits on another.
  for (let it = 0; it < 80; it++) {
    keepIn();
    if (collide() < 0.5) break;
  }
  keepIn();
  const placed: Placed[] = [];
  groups.forEach((g, i) => g.all.forEach((j) => (placed[j] = { x: nodes[i].x, y: nodes[i].y, r: nodes[i].r })));
  return { dots: placed, dot: dm, main, inset, ma, frame, tray, at, narrow };
}
