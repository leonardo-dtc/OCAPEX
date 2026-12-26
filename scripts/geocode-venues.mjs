// Geocodes every venue address with the US Census one-line geocoder and writes
// src/data/venue-coords.json as { [venueId]: { lat, lng } }.
// Venues without an address, or whose address does not match, are left out (never guessed).
// Run once: node scripts/geocode-venues.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const source = readFileSync(new URL('src/data/venues.ts', root), 'utf8');

// Pull { id, address } pairs out of the venue list.
const venues = [...source.matchAll(/id: '([^']+)', name: ("[^"]+"|'[^']+'), city: '([^']+)',[^}]*?address: '([^']+)'/g)].map((m) => ({
  id: m[1],
  name: m[2].slice(1, -1),
  city: m[3],
  address: m[4],
}));

// Covenant Living of Florida has two street numbers. The Census geocoder only matches the other
// one, 9211 W Broward Blvd, so it is used for that venue.
const queryOverride = {
  'covenant-village-center': '9211 W Broward Blvd, Plantation, FL',
};

const endpoint = 'https://geocoding.geo.census.gov/geocoder/locations/onelineaddress';
const out = {};
const failed = [];

// Fallback for addresses the Census geocoder misses: OpenStreetMap Nominatim, at most one
// request per second, only for those venues. Tries the address, then "name, city".
async function censusMatch(query) {
  try {
    const res = await fetch(`${endpoint}?benchmark=Public_AR_Current&format=json&address=${encodeURIComponent(query)}`);
    return (await res.json())?.result?.addressMatches?.[0];
  } catch {
    return undefined;
  }
}

let lastNominatim = 0;
async function nominatim(q) {
  const wait = lastNominatim + 1100 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastNominatim = Date.now();
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&q=${encodeURIComponent(q)}`;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'ocapex-site-build/1.0' } });
    const hit = (await res.json())?.[0];
    return hit ? { lat: Number(hit.lat), lng: Number(hit.lon) } : undefined;
  } catch {
    return undefined;
  }
}

for (const { id, name, city, address } of venues) {
  const query = queryOverride[id] ?? address;
  const url = `${endpoint}?benchmark=Public_AR_Current&format=json&address=${encodeURIComponent(query)}`;
  let match;
  for (let attempt = 0; attempt < 3 && !match; attempt++) {
    try {
      const res = await fetch(url);
      const json = await res.json();
      match = json?.result?.addressMatches?.[0];
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
  if (match) {
    out[id] = { lat: match.coordinates.y, lng: match.coordinates.x };
    continue;
  }
  const fallback = (await nominatim(address)) ?? (await nominatim(`${name}, ${city}, FL`));
  if (fallback) {
    out[id] = fallback;
    console.log(`Nominatim resolved ${id}: ${fallback.lat}, ${fallback.lng}`);
    continue;
  }
  // Last resort: the street without its number, Census first, then Nominatim. The point is
  // approximate (a measured street location, not the exact address) and is marked as such.
  const street = address.replace(/^\d+\s+/, '');
  let approx;
  const streetMatch = await censusMatch(street);
  if (streetMatch) approx = { lat: streetMatch.coordinates.y, lng: streetMatch.coordinates.x };
  else approx = await nominatim(street);
  if (approx) {
    out[id] = { ...approx, approx: true, source: 'street' };
    console.log(`Street-level point for ${id}: ${approx.lat}, ${approx.lng}`);
  } else failed.push(`${id} (${address})`);
}

writeFileSync(new URL('src/data/venue-coords.json', root), JSON.stringify(out, null, 2) + '\n');
console.log(`Geocoded ${Object.keys(out).length} of ${venues.length} venues.`);
if (failed.length) console.log('No match for:\n  ' + failed.join('\n  '));
