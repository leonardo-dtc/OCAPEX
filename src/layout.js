const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/our-mission.html', label: 'Our Mission' },
  { href: '/the-team.html', label: 'The Team' },
  { href: '/events.html', label: 'Events' },
  { href: '/gallery.html', label: 'Gallery' }
];

function currentPath() {
  const path = window.location.pathname;
  if (path === '/' || path.endsWith('/index.html')) return '/';
  return path;
}

export function renderHeader() {
  const path = currentPath();
  const links = NAV_LINKS.map(link => {
    const isActive = link.href === path;
    return `<a href="${link.href}"${isActive ? ' class="is-active"' : ''}>${link.label}</a>`;
  }).join('');

  document.body.insertAdjacentHTML('afterbegin', `
    <header class="site-header" id="siteHeader">
      <div class="container">
        <a href="/" class="brand">OCAPEX</a>
        <nav class="nav" id="siteNav">${links}</nav>
        <button class="nav-toggle" id="navToggle" aria-label="Toggle menu" aria-expanded="false">
          <span></span><span></span><span></span>
        </button>
      </div>
    </header>
  `);
}

const SOCIAL_LINKS = [
  {
    href: 'https://www.instagram.com/oca_o8/',
    label: 'Instagram',
    svg: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" stroke="currentColor" stroke-width="2.1"><g transform="translate(12 12) scale(0.85) translate(-12 -12)"><rect x="2.2" y="2.2" width="19.6" height="19.6" rx="6" fill="none"/><circle cx="12" cy="12" r="4.5" fill="none"/><circle cx="17.6" cy="6.4" r="1.15" fill="currentColor" stroke="none"/></g></svg>'
  },
  {
    href: 'https://www.facebook.com/lian.he.5074',
    label: 'Facebook',
    svg: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><g transform="translate(12.125 13.05) scale(0.847) translate(-12.125 -13.05)"><path d="M13.5 21.9v-8.1h2.72l.41-3.15h-3.13V8.66c0-.91.25-1.53 1.56-1.53h1.66V4.31c-.29-.04-1.27-.12-2.42-.12-2.4 0-4.04 1.46-4.04 4.15v2.32H7.53v3.15h2.73v8.1h3.24Z"/></g></svg>'
  },
  {
    href: 'https://www.youtube.com/@OCApex',
    label: 'YouTube',
    svg: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><g transform="translate(12 11.75) scale(0.85) translate(-12 -11.75)"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.97C18.88 4 12 4 12 4s-6.88 0-8.59.45A2.78 2.78 0 0 0 1.46 6.42 29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33 2.78 2.78 0 0 0 1.95 1.97C5.12 19.5 12 19.5 12 19.5s6.88 0 8.59-.45a2.78 2.78 0 0 0 1.95-1.97 29 29 0 0 0 .46-5.33 29 29 0 0 0-.46-5.33ZM9.75 15.02V8.48l5.75 3.27-5.75 3.27Z"/></g></svg>'
  },
  {
    href: 'https://www.tiktok.com/@ocapexensemble',
    label: 'TikTok',
    svg: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><g transform="translate(12.78 11.85) scale(0.761) translate(-12.78 -11.85)"><path d="M16.6 2h-3.14v13.6a2.79 2.79 0 1 1-1.98-2.67v-3.2a6.02 6.02 0 1 0 5.12 5.95V8.34a7.34 7.34 0 0 0 4.4 1.46V6.66a4.2 4.2 0 0 1-4.4-4.66Z"/></g></svg>'
  }
];

export function renderFooter() {
  const socialLinks = SOCIAL_LINKS.map(({ href, label, svg }) =>
    `<a href="${href}" aria-label="${label}" target="_blank" rel="noopener">${svg}</a>`
  ).join('');

  document.body.insertAdjacentHTML('beforeend', `
    <footer class="site-footer">
      <div class="container">
        <div class="social-row">${socialLinks}</div>
        <p>&copy; 2022 OCAPEX</p>
        <p class="footer-credit">Website by Leonardo Carvalho</p>
      </div>
    </footer>
  `);
}

export function initHeaderBehavior() {
  const header = document.getElementById('siteHeader');
  const toggle = document.getElementById('navToggle');
  const nav = document.getElementById('siteNav');
  if (!header) return;

  let lastY = window.scrollY;

  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 20);

    if (y > lastY && y > 120) {
      header.classList.add('is-hidden');
    } else {
      header.classList.remove('is-hidden');
    }
    lastY = y;
  }, { passive: true });

  toggle?.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    toggle.classList.toggle('is-open', isOpen);
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  nav?.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      nav.classList.remove('is-open');
      toggle?.classList.remove('is-open');
      toggle?.setAttribute('aria-expanded', 'false');
    });
  });
}
