const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initReveal() {
  const targets = document.querySelectorAll('.reveal:not(.reveal-observed)');
  if (!targets.length) return;

  // Reduced motion: content is simply there. (The CSS also zeroes the
  // transitions as a belt-and-braces fallback.)
  if (prefersReducedMotion()) {
    targets.forEach(el => {
      el.classList.add('reveal-observed', 'is-visible');
    });
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
        // Once the staggered entrance has finished, zero the delay inline so
        // hover/press transitions on cards respond instantly instead of
        // inheriting the entrance stagger.
        setTimeout(() => {
          entry.target.style.transitionDelay = '0s';
        }, 1400);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });

  // Stagger index is scoped per reveal-group (falling back to a shared
  // counter for stray .reveal elements with no group parent) so cards in one
  // grid always start their cascade at --i:0, instead of inheriting whatever
  // count a *different*, unrelated group happened to leave off at. Without
  // this, elements in a later group could all land on nearly the same --i
  // (mod 8) as elements in an earlier one and end up animating in together
  // rather than visibly cascading.
  const groupCounters = new Map();
  let strayCounter = 0;

  targets.forEach(el => {
    const group = el.closest('.reveal-group');
    let i;
    if (group) {
      i = groupCounters.get(group) || 0;
      groupCounters.set(group, i + 1);
    } else {
      i = strayCounter++;
    }
    el.style.setProperty('--i', i % 8);
    el.classList.add('reveal-observed');
    observer.observe(el);
  });
}

export function initCounters() {
  const counters = document.querySelectorAll('[data-count-to]');
  if (!counters.length) return;

  const animate = (el) => {
    const target = parseInt(el.dataset.countTo, 10);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';

    if (prefersReducedMotion()) {
      el.textContent = prefix + target.toLocaleString() + suffix;
      return;
    }

    const duration = 1400;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = prefix + Math.round(target * eased).toLocaleString() + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animate(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach(el => observer.observe(el));
}
