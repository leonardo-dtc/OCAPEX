import { describe, it, expect } from 'vitest';
import type { Venue, OcEvent } from '../../src/data/types';
import { projectSouthFlorida, mapPins, pinRadius, venueTypeLabel, placeMap, placePanels, placesLead, regionMaps } from '../../src/lib/map';
import { events as realEvents, venues as realVenues } from '../fixtures/record';
import map from '../../src/assets/map/south-florida.json';

const v = (id: string, o: Partial<Venue> = {}): Venue => ({ id, name: id, city: 'x', state: 'FL', venueType: 'senior-living', ...o });
const ev = (o: Partial<OcEvent> = {}): OcEvent => ({ id: 'e', title: 't', date: '2025-01-01', venueId: 'v', type: 'community', status: 'confirmed', ...o });

describe('projectSouthFlorida', () => {
  const boca = projectSouthFlorida(-80.13, 26.37)!;
  const ftl = projectSouthFlorida(-80.14, 26.12)!;
  const boynton = projectSouthFlorida(-80.09, 26.53)!;

  it('projects Boca Raton, Fort Lauderdale and Boynton Beach inside the viewBox', () => {
    for (const p of [boca, ftl, boynton]) {
      expect(p).not.toBeNull();
      expect(p[0]).toBeGreaterThanOrEqual(0);
      expect(p[0]).toBeLessThanOrEqual(600);
      expect(p[1]).toBeGreaterThanOrEqual(0);
      expect(p[1]).toBeLessThanOrEqual(520);
    }
  });
  it('puts north up', () => {
    expect(boynton[1]).toBeLessThan(boca[1]);
    expect(boca[1]).toBeLessThan(ftl[1]);
  });
  it('returns null outside the extent', () => {
    expect(projectSouthFlorida(-71.55, 42.61)).toBeNull();
    expect(projectSouthFlorida(Number.NaN, 26)).toBeNull();
  });
});

describe('map data', () => {
  it('has the contracted shape and stays small', () => {
    expect(map.width).toBe(600);
    expect(map.height).toBe(520);
    expect(map.bounds).toHaveLength(2);
    expect(map.paths.length).toBeGreaterThanOrEqual(3);
    expect(JSON.stringify(map).length).toBeLessThanOrEqual(30 * 1024);
  });
});

describe('mapPins', () => {
  it('skips venues without coordinates and venues that project to null', () => {
    const venues = [
      v('a', { lat: 26.37, lng: -80.13 }),
      v('no-coords'),
      v('half', { lat: 26.3 }),
      v('far', { lat: 42.61, lng: -71.55 }),
    ];
    const pins = mapPins(venues, new Map([['a', 4], ['no-coords', 2]]));
    expect(pins.map((p) => p.venue.id)).toEqual(['a']);
    expect(pins[0].count).toBe(4);
    expect(pins[0].r).toBe(pinRadius(4));
  });
});

describe('placeMap', () => {
  const venues = [
    v('boca', { lat: 26.37, lng: -80.13 }),
    v('ftl', { lat: 26.12, lng: -80.14 }),
    v('no-coords'),
    v('mentor-only', { lat: 26.53, lng: -80.09 }),
    v('groton', { lat: 42.61, lng: -71.55 }),
    v('never'),
  ];
  const events = [
    ev({ id: '1', venueId: 'boca' }),
    ev({ id: '2', venueId: 'boca' }),
    ev({ id: '3', venueId: 'ftl' }),
    ev({ id: '4', venueId: 'no-coords' }),
    ev({ id: '5', venueId: 'mentor-only', type: 'mentorship' }),
    ev({ id: '6', venueId: 'groton', chapter: 'groton' }),
    ev({ id: '7', venueId: 'ftl', status: 'tentative' }),
    ev({ id: '8', venueId: 'never', date: '2027-01-01' }),
  ];
  const m = placeMap(events, venues, '2026-11-08');

  it('counts South Florida places with a listed performance', () => {
    expect(m.places).toBe(3);
  });

  it('splits them into drawn pins and unmapped venues that add up to the places', () => {
    expect(m.pins.map((p) => p.venue.id).sort()).toEqual(['boca', 'ftl']);
    expect(m.pins.find((p) => p.venue.id === 'boca')!.count).toBe(2);
    expect(m.unmapped.map((x) => x.id)).toEqual(['no-coords']);
    expect(m.pins.length + m.unmapped.length).toBe(m.places);
  });

  it('leaves out mentorship sessions, chapter events, tentative and future events', () => {
    const ids = [...m.pins.map((p) => p.venue.id), ...m.unmapped.map((x) => x.id)];
    for (const id of ['mentor-only', 'groton', 'never']) expect(ids).not.toContain(id);
  });
});

describe('placePanels (the Impact map: two regions, a dot per place)', () => {
  const today = '2026-11-28';
  const panels = placePanels(realEvents, realVenues, today);
  const [fl, ma] = panels;
  const regions = regionMaps(realEvents, realVenues, today);
  const rel = (p: { r: number }, panel: { viewBox: { w: number } }) => p.r / panel.viewBox.w;

  it('is South Florida, then Massachusetts, each with its chapter', () => {
    expect(panels.map((p) => [p.id, p.name, p.chapter])).toEqual([
      ['south-florida', 'South Florida', 'south-florida'],
      ['massachusetts', 'Massachusetts', 'groton'],
    ]);
  });

  it('pins every mapped place of its region, inside the panel', () => {
    panels.forEach((panel, i) => {
      expect(panel.pins.map((p) => p.venue.id).sort()).toEqual(regions[i].pins.map((p) => p.venue.id).sort());
      const { x, y, w, h } = panel.viewBox;
      for (const p of panel.pins) {
        expect(p.x - p.r, p.venue.id).toBeGreaterThanOrEqual(x);
        expect(p.x + p.r, p.venue.id).toBeLessThanOrEqual(x + w);
        expect(p.y - p.r, p.venue.id).toBeGreaterThanOrEqual(y);
        expect(p.y + p.r, p.venue.id).toBeLessThanOrEqual(y + h);
      }
    });
    expect(ma.pins.map((p) => p.venue.id)).toEqual(['rivercourt-residences']);
  });

  it('sizes each dot by visits, the same number of visits the same size in either panel', () => {
    const sorted = [...fl.pins].sort((a, b) => a.count - b.count);
    for (let i = 1; i < sorted.length; i++) expect(sorted[i].r).toBeGreaterThanOrEqual(sorted[i - 1].r);
    expect(sorted.at(-1)!.r).toBeGreaterThan(sorted[0].r);
    const one = fl.pins.find((p) => p.count === 1)!;
    expect(rel(ma.pins[0], ma)).toBeCloseTo(rel(one, fl), 4);
  });

  it('keeps every dot visible: no two overlap, and each stays near its place', () => {
    for (const panel of panels)
      for (let a = 0; a < panel.pins.length; a++) {
        const A = panel.pins[a];
        const raw = regions.flatMap((r) => r.pins).find((p) => p.venue.id === A.venue.id)!;
        expect(Math.hypot(A.x - raw.x, A.y - raw.y), A.venue.id).toBeLessThanOrEqual(panel.viewBox.w * 0.2);
        for (let b = a + 1; b < panel.pins.length; b++) {
          const B = panel.pins[b];
          expect(Math.hypot(A.x - B.x, A.y - B.y), `${A.venue.id} / ${B.venue.id}`).toBeGreaterThanOrEqual(A.r + B.r - 0.01);
        }
      }
  });

  it('lists every place of the chapter, most visits first, the unmapped ones too', () => {
    expect(fl.places.length).toBe(29);
    expect(ma.places.map((p) => [p.venue.id, p.count, p.pinned])).toEqual([['rivercourt-residences', 1, true]]);
    const counts = fl.places.map((p) => p.count);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    expect(fl.places.filter((p) => !p.pinned).map((p) => p.venue.id).sort()).toEqual(['morselife-home']);
  });
});

describe('placesLead (the Where we play sentence agrees with its counts)', () => {
  it('reads today’s counts', () => {
    expect(placesLead({ places: 29, states: 2, returning: 5 })).toBe('We have played in 29 places in two states. Five of them have hosted us three or more times because our objective is not to just play and leave, but create a community of partnership and trust. Each dot is a location, its size dependent on the amount of visits.');
  });
  it('is singular where a count is one', () => {
    expect(placesLead({ places: 1, states: 1, returning: 1 })).toBe('We have played in 1 place in one state. It has hosted us three or more times because our objective is not to just play and leave, but create a community of partnership and trust. Each dot is a location, its size dependent on the amount of visits.');
    expect(placesLead({ places: 12, states: 1, returning: 1 })).toBe('We have played in 12 places in one state. One of them has hosted us three or more times because our objective is not to just play and leave, but create a community of partnership and trust. Each dot is a location, its size dependent on the amount of visits.');
  });
  it('leaves out how many have hosted us again when no place has hosted us three times', () => {
    expect(placesLead({ places: 3, states: 2, returning: 0 })).toBe('We have played in 3 places in two states. Each dot is a location, its size dependent on the amount of visits.');
  });
});

describe('pinRadius', () => {
  it('increases with visits and caps at 14', () => {
    expect(pinRadius(2)).toBeGreaterThan(pinRadius(1));
    expect(pinRadius(9)).toBeGreaterThan(pinRadius(4));
    expect(pinRadius(1)).toBe(7);
    expect(pinRadius(1000)).toBe(14);
  });
});

describe('venueTypeLabel', () => {
  it('is human readable', () => {
    expect(venueTypeLabel('senior-living')).toBe('Senior living');
    expect(venueTypeLabel('hospital')).toBe('Hospitals');
  });
});
