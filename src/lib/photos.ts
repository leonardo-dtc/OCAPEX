import type { ImageMetadata } from 'astro';
import manifest from '../data/photos.json';

// Only the photos the site uses. Every image imported here ships its original file into
// dist/_astro unless a page transforms it, so a catch-all glob shipped ~7.5 MB of unused JPGs and
// PNGs (partner logos among them). The manifest uses gallery/, mentorship/ and one events/ file; pages
// name mentorship/first-session-poster, the team/ and health/ photos and the few in home/.
// A photo outside these patterns makes photo() throw, so the build fails loudly: add it here.
const modules = import.meta.glob<{ default: ImageMetadata }>(
  [
    '/src/assets/photos/gallery/**/*.{jpg,jpeg,png}',
    '/src/assets/photos/mentorship/*.{jpg,jpeg,png}',
    '/src/assets/photos/events/special-08.jpg',
    '/src/assets/photos/team/*.{jpg,jpeg,png}',
    '/src/assets/photos/home/who-we-are-2.jpg',
    '/src/assets/photos/home/who-we-are-3.jpg',
    // The hero's three that are in no concert's gallery (src/data/hero-photos.ts).
    '/src/assets/photos/home/{sound-of-giving-gifts,cura-living-quartet,covenant-village-talk,arbor-pianist}.jpg',
    // OCAPEX@Health on Programs: the clip's still, and a close crop of a photo in Aston Gardens' gallery.
    '/src/assets/photos/health/*.jpg',
    // Join's guitarist: a close crop of the first photo in Life Care Center of Nashoba Valley's gallery.
    '/src/assets/photos/home/groton-guitarist.jpg',
  ],
  { eager: true },
);

const PREFIX = '/src/assets/photos/';
const byPath = new Map<string, ImageMetadata>();
for (const [key, mod] of Object.entries(modules)) byPath.set(key.slice(PREFIX.length), mod.default);

/** An asset by path relative to src/assets/photos/. Throws if missing. */
export function photo(path: string): ImageMetadata {
  const img = byPath.get(path);
  if (!img) throw new Error(`Photo not found: ${path}`);
  return img;
}

/** Photos for an event id, in manifest order. Unknown ids yield []. */
export function eventPhotos(id: string): { image: ImageMetadata; alt: string }[] {
  const list = (manifest as Record<string, { file: string; alt: string }[]>)[id] ?? [];
  return list.map((p) => ({ image: photo(p.file), alt: p.alt }));
}
