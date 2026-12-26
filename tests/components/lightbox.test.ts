// @vitest-environment jsdom
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { initLightbox } from '../../src/scripts/lightbox';

const thumb = (group: string, n: number) =>
  `<button class="photo-thumb" data-full="/${group}-${n}.webp" data-group="${group}" data-caption="${group}"><img alt="" src="/s.webp"></button>`;
const $ = (id: string) => document.getElementById(id)!;
const shown = () => $('lightboxImage').getAttribute('src');

function touch(type: string, x = 0, y = 0, fingers = 1): void {
  const ev = new Event(type, { bubbles: true });
  Object.defineProperty(ev, 'touches', { value: Array.from({ length: type === 'touchend' ? 0 : fingers }, () => ({ clientX: x, clientY: y })) });
  $('lightboxImage').dispatchEvent(ev);
}
const swipe = (dx: number, dy = 0, fingers = 1) => {
  touch('touchstart', 200, 200, fingers);
  touch('touchmove', 200 + dx / 2, 200 + dy / 2, fingers);
  touch('touchmove', 200 + dx, 200 + dy, fingers);
  touch('touchend');
};

beforeAll(() => {
  window.matchMedia ??= vi.fn().mockReturnValue({ matches: true, addEventListener() {}, removeEventListener() {} });
});
beforeEach(() => {
  document.body.innerHTML = `<main>${thumb('a', 1)}${thumb('a', 2)}${thumb('a', 3)}${thumb('b', 1)}</main>
    <div id="lightbox" hidden><button id="lightboxClose"></button><button id="lightboxPrev"></button><button id="lightboxNext"></button>
    <p id="lightboxCount"></p><figure><img id="lightboxImage" alt=""><figcaption id="lightboxCaption"></figcaption></figure></div>`;
  initLightbox(document);
});
const openAt = (n: number) => document.querySelectorAll<HTMLElement>('.photo-thumb')[n].click();

describe('the photo viewer', () => {
  it('says which photo of how many it shows, and nothing for a photo on its own', () => {
    openAt(1);
    expect($('lightboxCount').textContent).toBe('2 of 3');
    $('lightboxNext').click();
    expect($('lightboxCount').textContent).toBe('3 of 3');
    $('lightboxNext').click();
    expect($('lightboxCount').textContent).toBe('1 of 3');
    $('lightboxClose').click();
    openAt(3);
    expect($('lightboxCount').textContent).toBe('');
  });

  it('moves on with a swipe to the left and back with one to the right', () => {
    openAt(0);
    swipe(-90);
    expect(shown()).toBe('/a-2.webp');
    swipe(90);
    expect(shown()).toBe('/a-1.webp');
  });

  it('stays on its photo for a short pull, a scroll, or two fingers', () => {
    openAt(0);
    swipe(-30);
    swipe(-60, 200);
    swipe(-120, 0, 2);
    expect(shown()).toBe('/a-1.webp');
    expect($('lightboxImage').style.translate).toBeFalsy();
  });
});
