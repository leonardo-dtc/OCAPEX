/** Header behaviour, ported from the old layout.js: hide on scroll down, mobile menu toggle, Esc closes. */

export function initHeader(): void {
  const header = document.getElementById('siteHeader');
  const toggle = document.getElementById('navToggle');
  const nav = document.getElementById('siteNav');
  if (!header) return;

  let lastY = window.scrollY;

  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 20);

      // Never slide the header away while the mobile menu hangs off it.
      if (y > lastY && y > 120 && !nav?.classList.contains('is-open')) {
        header.classList.add('is-hidden');
      } else {
        header.classList.remove('is-hidden');
      }
      lastY = y;
    },
    { passive: true },
  );

  // A slid-away header must never hide the link that has focus (WCAG 2.4.11).
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));

  const closeNav = () => {
    nav?.classList.remove('is-open');
    toggle?.classList.remove('is-open');
    toggle?.setAttribute('aria-expanded', 'false');
  };

  toggle?.addEventListener('click', () => {
    if (!nav) return;
    const isOpen = nav.classList.toggle('is-open');
    toggle.classList.toggle('is-open', isOpen);
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  nav?.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeNav));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav?.classList.contains('is-open')) {
      closeNav();
      toggle?.focus();
    }
  });
}
