import { setPageInert } from './layout.js';

function initLightbox() {
  const lightbox = document.getElementById('lightbox');
  const closeBtn = document.getElementById('lightboxClose');
  const prevBtn = document.getElementById('lightboxPrev');
  const nextBtn = document.getElementById('lightboxNext');
  const imageEl = document.getElementById('lightboxImage');
  const captionEl = document.getElementById('lightboxCaption');
  const thumbs = Array.from(document.querySelectorAll('.gallery-thumb'));
  if (!lightbox || !thumbs.length) return;

  let lastFocused = null;
  let currentGroup = [];
  let currentIndex = -1;

  function render() {
    const thumb = currentGroup[currentIndex];
    if (!thumb) return;
    imageEl.src = thumb.dataset.full;
    imageEl.alt = thumb.dataset.caption || '';
    captionEl.textContent = thumb.dataset.caption || '';

    // Single-photo groups: hide arrows entirely rather than a no-op wraparound.
    const showNav = currentGroup.length > 1;
    prevBtn.style.display = showNav ? '' : 'none';
    nextBtn.style.display = showNav ? '' : 'none';
  }

  function open(thumb) {
    lastFocused = document.activeElement;
    const groupId = thumb.dataset.group;
    currentGroup = thumbs.filter(t => t.dataset.group === groupId);
    currentIndex = currentGroup.indexOf(thumb);
    render();
    lightbox.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    setPageInert(true);
    closeBtn.focus();
  }

  function close() {
    // Leave the current image in place while the lightbox fades out —
    // render() replaces it before the next open, so nothing stale flashes.
    lightbox.classList.remove('is-open');
    document.body.style.overflow = '';
    setPageInert(false);
    if (lastFocused) lastFocused.focus();
  }

  function showPrev() {
    if (currentGroup.length < 2) return;
    currentIndex = (currentIndex - 1 + currentGroup.length) % currentGroup.length;
    render();
  }

  function showNext() {
    if (currentGroup.length < 2) return;
    currentIndex = (currentIndex + 1) % currentGroup.length;
    render();
  }

  thumbs.forEach(thumb => {
    thumb.addEventListener('click', () => open(thumb));
  });

  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', showPrev);
  nextBtn.addEventListener('click', showNext);

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) close();
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') showPrev();
    if (e.key === 'ArrowRight') showNext();
  });
}

initLightbox();
