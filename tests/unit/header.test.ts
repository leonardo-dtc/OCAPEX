// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { initHeader } from '../../src/scripts/header';

const HTML = `<a class="skip-link" href="#main-content">Skip</a>
<header class="site-header" id="siteHeader">
  <a href="/" class="brand"><span class="dot" aria-hidden="true"></span>OCAPEX</a>
  <button class="nav-toggle" id="navToggle" type="button" aria-expanded="false" aria-controls="siteNav"></button>
  <div class="menu" id="siteNav">
    <nav><a id="first" href="/our-story.html">Our Story</a></nav>
    <a id="donate" href="/donate.html" class="donate">Donate</a>
    <a href="/join.html" class="join-menu btn btn--outline">Join</a>
  </div>
  <div class="actions">
    <a href="/join.html" class="join btn btn--outline btn--sm">Join</a>
    <a id="cta" href="/host-a-visit.html" class="cta btn btn--primary btn--sm">Host a visit</a>
  </div>
</header>
<main id="main-content"><a id="inside" href="#x">x</a></main>`;

function scrollTo(y: number) {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
  window.dispatchEvent(new Event('scroll'));
}

afterEach(() => {
  document.body.innerHTML = '';
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
});

describe('initHeader (I7, WCAG 2.4.11)', () => {
  it('hides on scroll down past 120px', () => {
    document.body.innerHTML = HTML;
    initHeader();
    scrollTo(400);
    expect(document.getElementById('siteHeader')!.classList.contains('is-hidden')).toBe(true);
  });

  it('comes back when focus moves into the hidden header', () => {
    document.body.innerHTML = HTML;
    initHeader();
    scrollTo(400);
    const header = document.getElementById('siteHeader')!;
    expect(header.classList.contains('is-hidden')).toBe(true);
    document.getElementById('cta')!.focus();
    expect(document.activeElement?.id).toBe('cta');
    expect(header.classList.contains('is-hidden')).toBe(false);
  });

  it('marks the header scrolled past 20px, for its hairline, and clears it at the top', () => {
    document.body.innerHTML = HTML;
    initHeader();
    const header = document.getElementById('siteHeader')!;
    scrollTo(40);
    expect(header.classList.contains('is-scrolled')).toBe(true);
    scrollTo(0);
    expect(header.classList.contains('is-scrolled')).toBe(false);
  });

  it('closes the menu when Donate, outside the nav but inside the menu, is followed', () => {
    document.body.innerHTML = HTML;
    initHeader();
    const toggle = document.getElementById('navToggle')!;
    const menu = document.getElementById('siteNav')!;
    toggle.click();
    expect(menu.classList.contains('is-open')).toBe(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    document.getElementById('donate')!.click();
    expect(menu.classList.contains('is-open')).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('focus outside the header leaves it hidden', () => {
    document.body.innerHTML = HTML;
    initHeader();
    scrollTo(400);
    document.getElementById('inside')!.focus();
    expect(document.getElementById('siteHeader')!.classList.contains('is-hidden')).toBe(true);
  });
});
