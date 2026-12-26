// Builds src/assets/map/south-florida.json and massachusetts.json from the US Census cartographic
// boundary files (public domain). Run once: node scripts/build-map.mjs
// The raw downloads are kept in the OS temp folder and are never committed.
// Keep PAD in step with src/lib/map.ts; the bounds are written into each JSON file.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { geoMercator, geoPath } from 'd3-geo';

const PAD = 12;
const WIDTH = 600;
const TOLERANCE = 0.35; // px, Douglas-Peucker
const MIN_RING_AREA = 6; // px^2, drops specks

// height: fixed, or null to fit the bounds' own aspect ratio at WIDTH.
const REGIONS = [
  {
    out: 'south-florida.json',
    url: 'https://www2.census.gov/geo/tiger/GENZ2023/shp/cb_2023_us_county_500k.zip',
    base: 'cb_2023_us_county_500k',
    field: 'GEOID',
    keep: new Set(['12099', '12011', '12086']), // Palm Beach, Broward, Miami-Dade
    bounds: [[-80.62, 25.2], [-79.95, 26.98]], // [[west, south], [east, north]]
    height: 520,
  },
  {
    out: 'massachusetts.json',
    url: 'https://www2.census.gov/geo/tiger/GENZ2023/shp/cb_2023_us_state_500k.zip',
    base: 'cb_2023_us_state_500k',
    field: 'STATEFP',
    keep: new Set(['25']),
    bounds: [[-73.55, 41.2], [-69.85, 42.9]],
    height: null,
  },
];

// Minimal DBF reader: returns one text field of each record.
function readField(buf, field) {
  const n = buf.readUInt32LE(4);
  const headerLen = buf.readUInt16LE(8);
  const recLen = buf.readUInt16LE(10);
  let off = 1;
  let col = null;
  for (let p = 32; buf[p] !== 0x0d; p += 32) {
    const name = buf.toString('ascii', p, p + 11).replace(/\0.*$/, '');
    const len = buf[p + 16];
    if (name === field) col = { off, len };
    off += len;
  }
  if (!col) throw new Error(`${field} field not found`);
  const out = [];
  for (let i = 0; i < n; i++) {
    const s = headerLen + i * recLen + col.off;
    out.push(buf.toString('ascii', s, s + col.len).trim());
  }
  return out;
}

// Minimal SHP reader for polygon records: returns rings per record (lon/lat).
function readPolygons(buf) {
  const records = [];
  let off = 100;
  while (off + 8 <= buf.length) {
    const contentLen = buf.readInt32BE(off + 4) * 2;
    const c = off + 8;
    const type = buf.readInt32LE(c);
    if (type === 0) records.push([]);
    else if (type === 5) {
      const numParts = buf.readInt32LE(c + 36);
      const numPoints = buf.readInt32LE(c + 40);
      const parts = [];
      for (let i = 0; i < numParts; i++) parts.push(buf.readInt32LE(c + 44 + i * 4));
      const pts0 = c + 44 + numParts * 4;
      const rings = parts.map((start, i) => {
        const end = i + 1 < numParts ? parts[i + 1] : numPoints;
        const ring = [];
        for (let j = start; j < end; j++) ring.push([buf.readDoubleLE(pts0 + j * 16), buf.readDoubleLE(pts0 + j * 16 + 8)]);
        return ring;
      });
      records.push(rings);
    } else throw new Error(`Unexpected shape type ${type}`);
    off = c + contentLen;
  }
  return records;
}

function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let maxD = 0;
    let idx = -1;
    const [x1, y1] = pts[a];
    const [x2, y2] = pts[b];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    for (let i = a + 1; i < b; i++) {
      const [x, y] = pts[i];
      const d = len === 0 ? Math.hypot(x - x1, y - y1) : Math.abs(dy * x - dx * y + x2 * y1 - y2 * x1) / len;
      if (d > maxD) { maxD = d; idx = i; }
    }
    if (maxD > tol) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

const area = (r) => Math.abs(r.reduce((sum, [x, y], i) => { const [x2, y2] = r[(i + 1) % r.length]; return sum + (x * y2 - x2 * y); }, 0) / 2);
const r1 = (v) => Math.round(v * 10) / 10;


async function build(region) {
  const dir = mkdtempSync(join(tmpdir(), 'census-'));
  const zip = join(dir, 'boundaries.zip');
  const res = await fetch(region.url);
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);
  writeFileSync(zip, Buffer.from(await res.arrayBuffer()));
  execFileSync('unzip', ['-o', '-q', zip, '-d', dir]);

  const base = join(dir, region.base);
  if (!existsSync(`${base}.shp`)) throw new Error('shapefile missing from archive');
  const ids = readField(readFileSync(`${base}.dbf`), region.field);
  const shapes = readPolygons(readFileSync(`${base}.shp`));
  if (ids.length !== shapes.length) throw new Error('dbf and shp record counts differ');

  const [[w, s], [e, n]] = region.bounds;
  const box = { type: 'MultiPoint', coordinates: [[w, s], [e, s], [e, n], [w, n]] };
  let height = region.height;
  if (height === null) {
    const [[, y0], [, y1]] = geoPath(geoMercator().fitWidth(WIDTH - 2 * PAD, box)).bounds(box);
    height = Math.ceil(y1 - y0) + 2 * PAD;
  }
  const projection = geoMercator().fitExtent([[PAD, PAD], [WIDTH - PAD, height - PAD]], box);

  const paths = [];
  shapes.forEach((rings, i) => {
    if (!region.keep.has(ids[i])) return;
    const d = rings
      .map((ring) => ring.map((p) => projection(p)))
      .filter((ring) => area(ring) >= MIN_RING_AREA)
      .map((ring) => simplify(ring, TOLERANCE))
      .filter((ring) => ring.length >= 4)
      .map((ring) => `M${ring.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}Z`)
      .join('');
    paths.push(d);
  });
  if (paths.length !== region.keep.size) throw new Error(`Expected ${region.keep.size} shapes, found ${paths.length}`);

  mkdirSync(new URL('../src/assets/map/', import.meta.url), { recursive: true });
  const out = JSON.stringify({ width: WIDTH, height, bounds: region.bounds, paths });
  writeFileSync(new URL(`../src/assets/map/${region.out}`, import.meta.url), out + '\n');
  console.log(`Wrote ${region.out}: ${out.length} bytes, ${paths.length} shapes, ${WIDTH}x${height}`);
}

for (const region of REGIONS) await build(region);
