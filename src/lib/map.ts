import { geoMercator } from 'd3-geo';
import type { ChapterId, OcEvent, Venue, VenueType } from '../data/types';
import southFlorida from '../assets/map/south-florida.json';
import massachusetts from '../assets/map/massachusetts.json';
import { performances } from './archive';
import { chapterOf } from './chapters';
import { CARE_KINDS, kindOf, kindsIn } from './essay';

// Build time only: imported from Astro frontmatter, never from a client script.
// PAD must match scripts/build-map.mjs, which projected the outline paths.
const PAD = 12;

interface MapFile { width: number; height: number; bounds: number[][]; paths: string[] }

function projector(map: MapFile) {
  const [[west, south], [east, north]] = map.bounds;
  const projection = geoMercator().fitExtent(
    [[PAD, PAD], [map.width - PAD, map.height - PAD]],
    { type: 'MultiPoint', coordinates: [[west, south], [east, south], [east, north], [west, north]] },
  );
  return (lng: number, lat: number): [number, number] | null => {
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
    if (lng < west || lng > east || lat < south || lat > north) return null;
    const p = projection([lng, lat]);
    if (!p) return null;
    return [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10];
  };
}

const projectSouthFlorida = projector(southFlorida);
const projectMassachusetts = projector(massachusetts);

/** Projects onto the South Florida map; null outside it. */
export function projectPoint(lng: number, lat: number): [number, number] | null {
  return projectSouthFlorida(lng, lat);
}

export function pinRadius(count: number): number {
  return Math.min(14, 4 + 3 * Math.sqrt(count));
}

export interface Pin { venue: Venue; x: number; y: number; r: number; count: number }

export function mapPins(venues: Venue[], counts: Map<string, number>, project = projectSouthFlorida): Pin[] {
  const pins: Pin[] = [];
  for (const venue of venues) {
    if (typeof venue.lat !== 'number' || typeof venue.lng !== 'number') continue;
    const p = project(venue.lng, venue.lat);
    if (!p) continue;
    const count = counts.get(venue.id) ?? 0;
    pins.push({ venue, x: p[0], y: p[1], r: pinRadius(count), count });
  }
  return pins;
}

export interface PlaceMap {
  /** Distinct South Florida venues with at least one listed performance. */
  places: number;
  /** Listed performances per venue, the basis for pin size. */
  counts: Map<string, number>;
  /** Places that can be drawn. */
  pins: Pin[];
  /** Places with no usable location (missing or out of range coordinates), listed in the Archive. */
  unmapped: Venue[];
}

/**
 * The single definition of "places we have played" for the map and its heading: venues of past
 * confirmed performances (mentorship sessions are not performances), in the South Florida chapter (other
 * chapters have their own region map, see regionMaps). pins.length + unmapped.length === places.
 */
export function placeMap(events: OcEvent[], venues: Venue[], today: string): PlaceMap {
  const counts = new Map<string, number>();
  for (const e of performances(events, today)) {
    if (chapterOf(e, venues) === 'south-florida') counts.set(e.venueId, (counts.get(e.venueId) ?? 0) + 1);
  }
  const pins = mapPins(venues, counts).filter((p) => p.count > 0);
  const pinned = new Set(pins.map((p) => p.venue.id));
  const unmapped = venues.filter((v) => counts.has(v.id) && !pinned.has(v.id));
  return { places: counts.size, counts, pins, unmapped };
}

export type RegionId = 'south-florida' | 'massachusetts';

export interface RegionMap {
  id: RegionId;
  name: string;
  width: number;
  height: number;
  /** SVG path data for the outline. */
  paths: string[];
  pins: Pin[];
  unmapped: Venue[];
}

/** One map per region: South Florida first, then Massachusetts. */
export function regionMaps(events: OcEvent[], venues: Venue[], today: string): RegionMap[] {
  const fl = placeMap(events, venues, today);
  const maCounts = new Map<string, number>();
  for (const e of performances(events, today)) {
    if (chapterOf(e, venues) === 'groton') maCounts.set(e.venueId, (maCounts.get(e.venueId) ?? 0) + 1);
  }
  const maPins = mapPins(venues, maCounts, projectMassachusetts).filter((p) => p.count > 0);
  const maPinned = new Set(maPins.map((p) => p.venue.id));
  return [
    { id: 'south-florida', name: 'South Florida', width: southFlorida.width, height: southFlorida.height, paths: southFlorida.paths, pins: fl.pins, unmapped: fl.unmapped },
    {
      id: 'massachusetts', name: 'Massachusetts', width: massachusetts.width, height: massachusetts.height, paths: massachusetts.paths, pins: maPins,
      unmapped: venues.filter((v) => maCounts.has(v.id) && !maPinned.has(v.id)),
    },
  ];
}

/* ------------------------------------------------- the places map (Impact) */

export interface PlacePin {
  venue: Venue; count: number; x: number; y: number; r: number; care: boolean;
  /** The kinds of place its concerts were in, most often first: Sunscape has assisted living and memory care. */
  kinds: VenueType[];
}
export interface PlaceRow { venue: Venue; count: number; pinned: boolean }

/** One region as a static panel: its outline cropped to where we play, a dot per place, and the list. */
export interface PlacePanel {
  id: RegionId;
  /** The panel's label: the region, exactly "South Florida" or "Massachusetts". */
  name: string;
  /** The chapter whose places these are. */
  chapter: ChapterId;
  viewBox: { x: number; y: number; w: number; h: number };
  paths: string[];
  /** North to south. */
  pins: PlacePin[];
  /** Every place of the chapter, most visits first, the ones with no mapped location too. */
  places: PlaceRow[];
}

const CHAPTER_OF_REGION: Record<RegionId, ChapterId> = { 'south-florida': 'south-florida', massachusetts: 'groton' };

/**
 * A dot's radius as a share of its panel's width, so that with both panels drawn at the same width
 * the same number of visits gives the same dot in either.
 */
export const pinShare = (visits: number): number => 0.016 + 0.0085 * Math.sqrt(visits);

/**
 * The Impact page's two panels (spec section 9: the two-region map with places by chapter). South
 * Florida is cropped to the coast where every pin is, with land inland; Massachusetts is the whole
 * state. Close dots (Delray Beach and Boca Raton) are nudged apart once, here, so none hides another;
 * they scale with their panel, so that holds at every width.
 */
export function placePanels(events: OcEvent[], venues: Venue[], today: string): PlacePanel[] {
  const counts = new Map<string, number>();
  for (const e of performances(events, today)) counts.set(e.venueId, (counts.get(e.venueId) ?? 0) + 1);
  const kindsAt = (venue: Venue): VenueType[] =>
    kindsIn(performances(events, today).filter((e) => e.venueId === venue.id).map((e) => ({ kind: kindOf(e, venue) })));
  return regionMaps(events, venues, today).map((region) => {
    const pins = region.pins;
    let box = { x: 0, y: 0, w: region.width, h: region.height };
    if (region.id === 'south-florida' && pins.length) {
      const xs = pins.map((p) => p.x), ys = pins.map((p) => p.y);
      const x0 = Math.min(...xs) - 70, x1 = Math.max(...xs) + 18;
      const y0 = Math.min(...ys) - 20, y1 = Math.max(...ys) + 20;
      box = { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) };
    }
    const placed = relax(
      pins.map((p) => ({
        venue: p.venue, count: p.count, x: p.x, y: p.y,
        r: Math.round(pinShare(p.count) * box.w * 100) / 100,
        care: CARE_KINDS.has(p.venue.venueType),
        kinds: kindsAt(p.venue),
      })),
      box,
    ).sort((a, b) => a.y - b.y || a.x - b.x);
    const chapter = CHAPTER_OF_REGION[region.id];
    const pinned = new Set(placed.map((p) => p.venue.id));
    const places = venues
      .filter((v) => counts.has(v.id) && (pinned.has(v.id) || region.unmapped.some((u) => u.id === v.id)))
      .map((venue) => ({ venue, count: counts.get(venue.id)!, pinned: pinned.has(venue.id) }))
      .sort((a, b) => b.count - a.count || a.venue.name.localeCompare(b.venue.name));
    return { id: region.id, name: region.name, chapter, viewBox: box, paths: region.paths, pins: placed, places };
  });
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** Where we play's opening, every noun and verb agreeing with its count. */
export function placesLead({ places, states, returning }: { places: number; states: number; returning: number }): string {
  const word = (n: number) => WORDS[n] ?? String(n);
  const first = `We have played in ${places} ${places === 1 ? 'place' : 'places'} in ${word(states)} ${states === 1 ? 'state' : 'states'}.`;
  const dot = 'Each dot is a location, its size dependent on the amount of visits.';
  if (returning === 0) return `${first} ${dot}`;
  const who = places === 1 ? 'It has' : returning === 1 ? 'One of them has' : `${word(returning).replace(/^./, (c) => c.toUpperCase())} of them have`;
  return `${first} ${who} hosted us three or more times because our objective is not to just play and leave, but create a community of partnership and trust. ${dot}`;
}

/** Nudges dots apart until none overlaps another, each pulled back toward its place, all kept in the box. */
function relax(pins: PlacePin[], box: { x: number; y: number; w: number; h: number }): PlacePin[] {
  const gap = box.w * 0.004;
  const nodes = pins.map((p, i) => {
    const a = i * 2.39996; // a deterministic spread, so dots on the same spot can part
    return { p, tx: p.x, ty: p.y, x: p.x + Math.cos(a) * 0.3, y: p.y + Math.sin(a) * 0.3 };
  });
  const collide = () => {
    let worst = 0;
    for (let a = 0; a < nodes.length; a++)
      for (let b = a + 1; b < nodes.length; b++) {
        const A = nodes[a], B = nodes[b];
        const min = A.p.r + B.p.r + gap;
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
    n.x = Math.min(box.x + box.w - n.p.r, Math.max(box.x + n.p.r, n.x));
    n.y = Math.min(box.y + box.h - n.p.r, Math.max(box.y + n.p.r, n.y));
  });
  for (let it = 0; it < 200; it++) {
    collide();
    nodes.forEach((n) => { n.x += (n.tx - n.x) * 0.06; n.y += (n.ty - n.y) * 0.06; });
  }
  for (let it = 0; it < 120; it++) {
    keepIn();
    if (collide() < 0.01) break;
  }
  keepIn();
  return nodes.map((n) => ({ ...n.p, x: Math.round(n.x * 10) / 10, y: Math.round(n.y * 10) / 10 }));
}

const LABELS: Record<VenueType, string> = {
  'senior-living': 'Senior living',
  'memory-care': 'Memory care',
  hospital: 'Hospitals',
  rehab: 'Rehab',
  'disability-care': 'Disability care',
  community: 'Community spaces',
  festival: 'Festivals',
  church: 'Churches',
  university: 'Universities',
  online: 'Online',
};

export function venueTypeLabel(type: VenueType): string {
  return LABELS[type];
}
