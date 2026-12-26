/**
 * A small QR encoder: byte mode, version 2 (25x25), error correction M, mask chosen by penalty.
 * Enough for a short URL (26 bytes at most). Pure, no dependencies. A faithful port of the verified
 * generator whose matrix is pinned in tests/fixtures/qr-donate.json.
 */
const N = 25;
const DATA_CODEWORDS = 28;
const EC_CODEWORDS = 16;

const EXP = new Array<number>(512).fill(0);
const LOG = new Array<number>(256).fill(0);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
}
const mul = (a: number, b: number) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

function reedSolomon(data: number[], n: number): number[] {
  let g = [1];
  for (let i = 0; i < n; i++) {
    const ng = new Array<number>(g.length + 1).fill(0);
    g.forEach((c, j) => {
      ng[j] ^= c;
      ng[j + 1] ^= mul(c, EXP[i]);
    });
    g = ng;
  }
  let rem = new Array<number>(n).fill(0);
  for (const d of data) {
    const f = d ^ rem[0];
    rem = [...rem.slice(1), 0];
    for (let j = 0; j < n; j++) rem[j] ^= mul(g[j + 1], f);
  }
  return rem;
}

const MASKS: ((r: number, c: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

/** 15 format bits for error level M and the given mask, most significant first. */
function formatBits(mask: number): number[] {
  const d = mask; // level M is 0b00
  let v = d << 10;
  for (let i = 14; i > 9; i--) if ((v >> i) & 1) v ^= 0x537 << (i - 10);
  const f = ((d << 10) | v) ^ 0x5412;
  return Array.from({ length: 15 }, (_, k) => (f >> (14 - k)) & 1);
}

function penalty(G: number[][]): number {
  let p = 0;
  const cols = G[0].map((_, c) => G.map((row) => row[c]));
  for (const lines of [G, cols]) {
    for (const line of lines) {
      let run = 1;
      for (let i = 1; i < N; i++) {
        if (line[i] === line[i - 1]) run++;
        else {
          if (run >= 5) p += run - 2;
          run = 1;
        }
      }
      if (run >= 5) p += run - 2;
    }
  }
  for (let r = 0; r < N - 1; r++)
    for (let c = 0; c < N - 1; c++) if (G[r][c] === G[r][c + 1] && G[r][c] === G[r + 1][c] && G[r][c] === G[r + 1][c + 1]) p += 3;
  const dark = G.reduce((s, row) => s + row.reduce((a, b) => a + b, 0), 0);
  p += Math.floor(Math.abs(Math.floor((dark * 100) / (N * N)) - 50) / 5) * 10;
  return p;
}

/** The QR matrix for `text` (true is a dark module), without the quiet zone. Throws over 26 bytes. */
export function encodeQr(text: string): boolean[][] {
  const bytes = [...new TextEncoder().encode(text)];
  if (bytes.length > 26) throw new Error('QR text too long for version 2-M (26 bytes at most)');

  const bits: number[] = [0, 1, 0, 0];
  for (let i = 7; i >= 0; i--) bits.push((bytes.length >> i) & 1);
  for (const c of bytes) for (let i = 7; i >= 0; i--) bits.push((c >> i) & 1);
  const terminator = Math.min(4, DATA_CODEWORDS * 8 - bits.length);
  for (let i = 0; i < terminator; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const cw: number[] = [];
  for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let i = 0; cw.length < DATA_CODEWORDS; i++) cw.push(i % 2 === 0 ? 0xec : 0x11);
  const all = [...cw, ...reedSolomon(cw, EC_CODEWORDS)];
  const stream: number[] = [];
  for (const c of all) for (let i = 7; i >= 0; i--) stream.push((c >> i) & 1);
  for (let i = 0; i < 7; i++) stream.push(0); // remainder bits

  const M: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  const R: boolean[][] = Array.from({ length: N }, () => new Array<boolean>(N).fill(false));
  const setf = (r: number, c: number, v: number) => {
    if (r >= 0 && r < N && c >= 0 && c < N) {
      M[r][c] = v;
      R[r][c] = true;
    }
  };
  // Finder patterns with their separators.
  for (const [r0, c0] of [[0, 0], [0, N - 7], [N - 7, 0]]) {
    for (let r = -1; r < 8; r++)
      for (let c = -1; c < 8; c++) {
        const dark = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setf(r0 + r, c0 + c, dark ? 1 : 0);
      }
  }
  // Timing patterns, the alignment pattern, the dark module.
  for (let i = 8; i < N - 8; i++) {
    setf(6, i, i % 2 === 0 ? 1 : 0);
    setf(i, 6, i % 2 === 0 ? 1 : 0);
  }
  for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) setf(18 + r, 18 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1 ? 1 : 0);
  setf(17, 8, 1);
  // Reserve the format areas.
  for (let i = 0; i < 9; i++) {
    if (!R[8][i]) setf(8, i, 0);
    if (!R[i][8]) setf(i, 8, 0);
  }
  for (let i = 0; i < 8; i++) {
    if (!R[8][N - 1 - i]) setf(8, N - 1 - i, 0);
    if (!R[N - 1 - i][8]) setf(N - 1 - i, 8, 0);
  }

  // Data placement: two-column strips, right to left, alternating up and down, skipping column 6.
  const coords: [number, number][] = [];
  let up = true;
  for (let c = N - 1; c > 0; c -= 2) {
    if (c === 6) c--;
    for (let k = 0; k < N; k++) {
      const r = up ? N - 1 - k : k;
      for (const cc of [c, c - 1]) if (!R[r][cc]) coords.push([r, cc]);
    }
    up = !up;
  }
  if (coords.length !== stream.length) throw new Error('QR layout mismatch');

  const pos1: [number, number][] = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]];
  const pos2: [number, number][] = [
    [N - 1, 8], [N - 2, 8], [N - 3, 8], [N - 4, 8], [N - 5, 8], [N - 6, 8], [N - 7, 8],
    [8, N - 8], [8, N - 7], [8, N - 6], [8, N - 5], [8, N - 4], [8, N - 3], [8, N - 2], [8, N - 1],
  ];
  const build = (mask: number): number[][] => {
    const G = M.map((row) => row.slice());
    coords.forEach(([r, c], i) => {
      G[r][c] = stream[i] ^ (MASKS[mask](r, c) ? 1 : 0);
    });
    const fb = formatBits(mask);
    pos1.forEach(([p, q], i) => (G[p][q] = fb[i]));
    pos2.forEach(([p, q], i) => (G[p][q] = fb[i]));
    G[17][8] = 1;
    return G;
  };

  let best: number[][] | null = null;
  let bestPenalty = Infinity;
  for (let m = 0; m < 8; m++) {
    const G = build(m);
    const p = penalty(G);
    if (p < bestPenalty) {
      best = G;
      bestPenalty = p;
    }
  }
  return best!.map((row) => row.map(Boolean));
}
