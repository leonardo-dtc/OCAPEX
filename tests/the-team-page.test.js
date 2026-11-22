import { describe, expect, it } from 'vitest';
import { loadPage } from './helpers.js';

describe('the-team.html markup', () => {
  const doc = loadPage('the-team.html');

  it('does not set aria-hidden on the bio modal wrapper', () => {
    const modal = doc.getElementById('bioModalLeonardo');
    expect(modal.hasAttribute('aria-hidden')).toBe(false);
  });

  it('hides the modal close glyph from its accessible name', () => {
    const closeBtn = doc.querySelector('.bio-modal-close');
    const glyph = closeBtn.querySelector('span');
    expect(closeBtn.getAttribute('aria-label')).toBe('Close');
    expect(glyph.getAttribute('aria-hidden')).toBe('true');
  });

  it('has a skip link and exactly one main landmark', () => {
    const skip = doc.querySelector('.skip-link');
    expect(skip.getAttribute('href')).toBe('#main-content');
    expect(doc.querySelectorAll('main#main-content').length).toBe(1);
  });

  it('server-renders navigation with this page marked active', () => {
    const hrefs = Array.from(doc.querySelectorAll('#siteNav a')).map(a => a.getAttribute('href'));
    expect(hrefs).toEqual([
      '/', '/our-mission.html', '/the-team.html', '/events.html', '/mentorship.html',
      '/gallery.html', '/contact.html'
    ]);
    const active = doc.querySelectorAll('#siteNav a.is-active');
    expect(active.length).toBe(1);
    expect(active[0].getAttribute('href')).toBe('/the-team.html');
  });

  it('has a title between 30 and 75 characters', () => {
    const title = doc.querySelector('title').textContent;
    expect(title.length).toBeGreaterThanOrEqual(30);
    expect(title.length).toBeLessThanOrEqual(75);
  });

  it('has a meta description between 120 and 160 characters', () => {
    const desc = doc.querySelector('meta[name="description"]').getAttribute('content');
    expect(desc.length).toBeGreaterThanOrEqual(120);
    expect(desc.length).toBeLessThanOrEqual(160);
  });

  it('has canonical, favicon, OG, Twitter, and CSP tags', () => {
    expect(doc.querySelector('link[rel="canonical"]').getAttribute('href')).toBe('https://ocapex.com/the-team.html');
    expect(doc.querySelector('link[rel="icon"]')).not.toBeNull();
    expect(doc.querySelector('meta[property="og:title"]')).not.toBeNull();
    expect(doc.querySelector('meta[property="og:url"]').getAttribute('content')).toBe('https://ocapex.com/the-team.html');
    expect(doc.querySelector('meta[name="twitter:card"]')).not.toBeNull();
    expect(doc.querySelector('meta[http-equiv="Content-Security-Policy"]')).not.toBeNull();
  });

  it('does not skip a heading level between h1 and the team card names', () => {
    const levels = Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6'))
      .map(el => Number(el.tagName[1]));
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1);
    }
  });

  it('sets width/height on team photos to prevent layout shift', () => {
    const dimensions = {
      'leonardo.jpg': [788, 900],
      'ziqi.jpg': [868, 900],
      'adriano.jpg': [789, 900],
      'christina.jpg': [647, 809],
      'willis.jpg': [720, 900],
      'abhay.jpg': [720, 900],
      'andrew.jpg': [720, 900],
      'zibo.jpg': [720, 900],
      'jayden.jpg': [720, 900],
      'leonardo-story.jpg': [696, 1024]
    };
    doc.querySelectorAll('img').forEach(img => {
      const filename = img.getAttribute('src').split('/').pop();
      const [w, h] = dimensions[filename];
      expect(img.getAttribute('width')).toBe(String(w));
      expect(img.getAttribute('height')).toBe(String(h));
    });
  });

  it('lists the six core team members with their roles', () => {
    const cards = doc.querySelectorAll('.team-section:not(.team-section--junior) .team-card');
    const people = Array.from(cards).map(card => [
      card.querySelector('.team-card-name').textContent,
      card.querySelector('.team-card-role').textContent
    ]);
    expect(people).toEqual([
      ['Leonardo Carvalho', 'Founder + President'],
      ['Ziqi Qin', 'Co-Founder + Vice President'],
      ['Adriano Carvalho', 'Co-Founder + Secretary'],
      ['Christina Koyama', 'Treasurer'],
      ['Willis Hongyuan Liu', 'Art Director'],
      ['Abhay Agarwal', 'General Manager']
    ]);
  });

  it('lists the junior team under its own labelled section', () => {
    const section = doc.querySelector('.team-section--junior');
    const heading = doc.getElementById(section.getAttribute('aria-labelledby'));
    expect(heading.textContent).toBe('Junior Team');
    const people = Array.from(section.querySelectorAll('.team-card')).map(card => [
      card.querySelector('.team-card-name').textContent,
      card.querySelector('.team-card-role').textContent
    ]);
    expect(people).toEqual([
      ['Andrew Chen', 'President'],
      ['Zibo Nie', 'Vice President'],
      ['Jayden Cheng', 'Art Director']
    ]);
  });

  it("opens Abhay's full profile from his card in a labelled dialog", () => {
    const trigger = doc.querySelector('[data-modal-target="bioModalAbhay"]');
    expect(trigger.closest('.team-card').querySelector('.team-card-name').textContent).toBe('Abhay Agarwal');
    const modal = doc.getElementById('bioModalAbhay');
    expect(modal.hasAttribute('aria-hidden')).toBe(false);
    const panel = modal.querySelector('[role="dialog"]');
    expect(doc.getElementById(panel.getAttribute('aria-labelledby')).textContent).toBe('Abhay Agarwal');
    expect(modal.querySelector('.bio-modal-close').getAttribute('aria-label')).toBe('Close');
    const text = modal.querySelector('.bio-modal-text').textContent;
    expect(text).toContain('Abhay founded Kind Kingdom in 2025');
    expect(text).toContain('He especially enjoys performing the violin for senior citizens');
    expect(text.trim().endsWith('Abhay enjoys playing tennis and reading books.')).toBe(true);
  });

  it('gives every team photo meaningful alt text naming the person', () => {
    doc.querySelectorAll('.team-card').forEach(card => {
      const name = card.querySelector('.team-card-name').textContent;
      expect(card.querySelector('img').getAttribute('alt')).toContain(name);
    });
  });
});
