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

initScrollCue();
initWhoWeAreSlideshow();
