import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

type Resolve = (to: string, hashMap: Record<string, string>, hash: string) => string;

function load(): Resolve {
  const src = readFileSync(join(process.cwd(), 'public/redirect.js'), 'utf8');
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
  dom.window.eval(src);
  return (dom.window as unknown as { __resolveTarget: Resolve }).__resolveTarget;
}

describe('redirect.js resolveTarget', () => {
  const resolve = load();

  it('carries the hash over to the target', () => {
    expect(resolve('/archive.html', {}, '#ev-x')).toBe('/archive.html#ev-x');
  });

  it('uses the hash map when the hash is mapped', () => {
    expect(resolve('/our-story.html', { '#partnerships': '/impact.html#partners' }, '#partnerships')).toBe('/impact.html#partners');
  });

  it('falls back to to + hash for an unknown hash', () => {
    expect(resolve('/our-story.html', { '#partnerships': '/impact.html#partners' }, '#nope')).toBe('/our-story.html#nope');
  });

  it('keeps the target hash when the page has none', () => {
    expect(resolve('/programs.html#mentorship', {}, '')).toBe('/programs.html#mentorship');
  });

  it('drops an incoming hash that would clobber the target hash', () => {
    expect(resolve('/programs.html#mentorship', {}, '#x')).toBe('/programs.html#mentorship');
  });

  it('ignores a hash that cannot be decoded instead of throwing', () => {
    expect(() => resolve('/archive.html', {}, '#%E0%A4%A')).not.toThrow();
    expect(resolve('/archive.html', {}, '#%E0%A4%A')).toBe('/archive.html');
  });
});
