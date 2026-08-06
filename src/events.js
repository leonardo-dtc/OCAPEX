import { featuredEvent, eventCategories } from './events-data.js';
import { initReveal } from './reveal.js';

// Shared cross-linking contract with the Gallery page — both sides compute
// anchor IDs with this exact function so "View in Gallery" links resolve
// without any further coordination. Do not change this without updating
// gallery.js identically.
function slugify(str) {
  return str.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}
function eventAnchorId(title, date) {
  return 'ev-' + slugify(title + ' ' + date);
}

// Categories that get the 3-up, slightly-larger card treatment (see the
// .event-grid--holiday rules in style.css). Holiday Performances is required
// by spec; Special Events is included too since, once rendered, the same
// treatment reads as more cohesive with its featured-card accents than the
// denser default grid does (see final report for the full reasoning).
const LARGE_GRID_CATEGORIES = new Set(['Holiday Performances', 'Special Events']);

function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function galleryLinkHtml(event) {
  // Prefer the explicit, stored id (set once in events-data.js and matched once
  // in gallery.html) over recomputing from title+date live — this is what
  // keeps the link stable if a title ever gets a wording tweak later.
  const id = event.id || eventAnchorId(event.title, event.date);
  return `<a class="event-gallery-link" href="gallery.html#${id}">View in Gallery &rarr;</a>`;
}

function renderFeatured() {
  const el = document.getElementById('featuredEvent');
  if (!el || !featuredEvent) return;

  el.innerHTML = `
    <div class="events-hero-image">
      <img src="${escapeHtml(featuredEvent.image)}" alt="${escapeHtml(featuredEvent.title)}" />
    </div>
    <div class="events-hero-copy">
      <h2>${escapeHtml(featuredEvent.title)}</h2>
      ${featuredEvent.address ? `<p class="event-address">${escapeHtml(featuredEvent.address)}</p>` : ''}
      <p class="event-date">${escapeHtml(featuredEvent.date)}</p>
    </div>
  `;
}

function placeholderCardHtml(event) {
  const hasImage = !!event.image;
  const cardClasses = ['event-card', 'event-card--placeholder', 'reveal'];
  if (event.featured) cardClasses.push('event-card--featured');

  return `
    <div class="${cardClasses.join(' ')}">
      <div class="event-card-image${hasImage ? '' : ' event-card-image--placeholder'}">
        ${event.featured ? '<span class="event-card-badge">&#9733; Featured</span>' : ''}
        ${hasImage
          ? `<img src="${escapeHtml(event.image)}" alt="${escapeHtml(event.title)}" loading="lazy" />
             <div class="event-card-image-overlay" aria-hidden="true"></div>`
          : '<span class="event-placeholder-icon" aria-hidden="true">&#9835;</span>'}
      </div>
      <div class="event-card-body">
        <span class="event-card-badge event-card-badge--placeholder">${escapeHtml(event.badgeLabel || 'Coming Soon')}</span>
        <h4>${escapeHtml(event.title)}</h4>
        ${event.address ? `<p class="event-address">${escapeHtml(event.address)}</p>` : ''}
        <p class="event-date">${escapeHtml(event.date)}</p>
      </div>
    </div>
  `;
}

function eventCardHtml(event) {
  if (event.placeholder) return placeholderCardHtml(event);

  const cardClasses = ['event-card', 'reveal'];
  if (event.featured) cardClasses.push('event-card--featured');

  return `
    <div class="${cardClasses.join(' ')}">
      <div class="event-card-image">
        ${event.featured ? '<span class="event-card-badge">&#9733; Featured</span>' : ''}
        <img src="${escapeHtml(event.image)}" alt="${escapeHtml(event.title)}" loading="lazy" />
      </div>
      <div class="event-card-body">
        <h4>${escapeHtml(event.title)}</h4>
        ${event.address ? `<p class="event-address">${escapeHtml(event.address)}</p>` : ''}
        <p class="event-date">${escapeHtml(event.date)}</p>
        ${galleryLinkHtml(event)}
      </div>
    </div>
  `;
}

function renderCategories() {
  const container = document.getElementById('eventCategories');
  if (!container || !eventCategories) return;

  container.innerHTML = eventCategories.map(category => {
    const gridClass = LARGE_GRID_CATEGORIES.has(category.name) ? ' event-grid--holiday' : '';
    return `
    <div class="event-category">
      <h3 class="event-category-title reveal">${escapeHtml(category.name)}</h3>
      <div class="event-grid${gridClass} reveal-group">
        ${category.events.map(eventCardHtml).join('')}
      </div>
    </div>
  `;
  }).join('');
}

renderFeatured();
renderCategories();

// The header/footer scripts already called initReveal() once on the
// elements present at that time. Call it again now that this file has
// injected new .reveal elements, so they also fade/slide in on scroll.
initReveal();
