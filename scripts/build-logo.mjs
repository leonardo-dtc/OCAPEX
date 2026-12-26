// Writes the logo files the site serves as they are, from the two drawings in src/assets/logo:
//   mark.svg   the orange note alone, for small sizes (header, browser tab, phone home screen)
//   badge.svg  the whole round logo with its lettering, for sizes where it can be read (footer, Google)
// Both are the original logo redrawn as vectors (docs/brand) in the site's colors.
// Run it after changing either drawing: node scripts/build-logo.mjs
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const mark = await readFile('src/assets/logo/mark.svg', 'utf8');
const badge = await readFile('src/assets/logo/badge.svg', 'utf8');
const PAPER = '#F6EFE4';

await writeFile('public/logo.svg', badge);
await writeFile('public/logo.png', await sharp(Buffer.from(badge), { density: 72 }).resize(720, 720).png({ palette: true }).toBuffer());

// A browser tab is 16px: the note alone, its stem and leaf heavier, in the round logo's gold ring.
const drawn = mark.replace(/<svg[^>]*>|<\/svg>/g, '').trim().replace('stroke-width="12"', 'stroke-width="50"');
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000">
  <circle cx="500" cy="500" r="470" fill="#FFFAF2" stroke="#E3A23C" stroke-width="60"/>
  <g transform="translate(500 500) scale(.6) translate(-826 -856)">
  ${drawn}
  </g>
</svg>
`;
await writeFile('public/favicon.svg', icon);
await writeFile('public/favicon-96.png', await sharp(Buffer.from(icon), { density: 72 }).resize(96, 96).png().toBuffer());

// iOS crops its own corners and shows no transparency.
const note = await sharp(Buffer.from(icon), { density: 72 }).resize(152, 152).png().toBuffer();
await writeFile(
  'public/apple-touch-icon.png',
  await sharp({ create: { width: 180, height: 180, channels: 3, background: PAPER } }).composite([{ input: note, left: 14, top: 14 }]).png({ palette: true }).toBuffer(),
);
