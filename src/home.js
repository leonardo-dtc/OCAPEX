const SCROLL_HIDE_THRESHOLD = 40;

function initScrollCue() {
  const scrollCue = document.querySelector('.scroll-cue');
  if (!scrollCue) return;

  const update = () => {
    scrollCue.classList.toggle('is-hidden', window.scrollY > SCROLL_HIDE_THRESHOLD);
  };

  window.addEventListener('scroll', update, { passive: true });
  update();
}

function initWhoWeAreSlideshow() {
  const slideshow = document.getElementById('whoWeAreSlideshow');
  if (!slideshow) return;

  const images = Array.from(slideshow.querySelectorAll('.photo-slideshow-img'));
  const dots = Array.from(slideshow.querySelectorAll('.photo-slideshow-dots span'));
  const prevBtn = slideshow.querySelector('.photo-slideshow-prev');
  const nextBtn = slideshow.querySelector('.photo-slideshow-next');
  if (!images.length) return;

  let index = images.findIndex(img => img.classList.contains('is-active'));
  if (index < 0) index = 0;

  const show = (newIndex) => {
    const total = images.length;
    index = ((newIndex % total) + total) % total;
    images.forEach((img, i) => img.classList.toggle('is-active', i === index));
    dots.forEach((dot, i) => dot.classList.toggle('is-active', i === index));
  };

  prevBtn?.addEventListener('click', () => show(index - 1));
  nextBtn?.addEventListener('click', () => show(index + 1));

  show(index);
}

import { setPageInert } from './layout.js';

function initFlyerPopup() {
  const modal = document.getElementById('flyerModal');
  if (!modal) return;

  // A flyer for a concert that already happened should never pop up. The
  // markup carries data-expires="YYYY-MM-DD" (the day after the event);
  // once that date arrives the popup silently retires itself.
  const expires = modal.dataset.expires;
  if (expires) {
    const cutoff = new Date(expires + 'T00:00:00');
    if (!Number.isNaN(cutoff.getTime()) && Date.now() >= cutoff.getTime()) return;
  }

  const STORAGE_KEY = 'ocapex-flyer-seen';
  const CLOSE_DURATION = 220;
  if (sessionStorage.getItem(STORAGE_KEY)) return;

  const lastFocused = document.activeElement;

  const close = () => {
    modal.classList.remove('is-open');
    sessionStorage.setItem(STORAGE_KEY, '1');
    setPageInert(false);
    if (lastFocused instanceof HTMLElement) lastFocused.focus();
    setTimeout(() => modal.classList.remove('is-visible'), CLOSE_DURATION);
  };

  modal.querySelector('.flyer-modal-close')?.addEventListener('click', close);
  modal.querySelector('.flyer-modal-overlay')?.addEventListener('click', close);
  modal.querySelector('.flyer-modal-link')?.addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) close();
  });

  modal.classList.add('is-visible');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      modal.classList.add('is-open');
      setPageInert(true);
      modal.querySelector('.flyer-modal-close')?.focus();
    });
  });
}

initScrollCue();
initWhoWeAreSlideshow();
initFlyerPopup();
