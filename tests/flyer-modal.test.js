import { beforeEach, describe, expect, it, vi } from 'vitest';

function renderModalMarkup() {
  document.body.innerHTML = `
    <div class="flyer-modal" id="flyerModal">
      <div class="flyer-modal-overlay"></div>
      <div class="flyer-modal-panel" role="dialog" aria-modal="true" aria-label="Sound of Giving Concert flyer">
        <button type="button" class="flyer-modal-close" aria-label="Close"><span aria-hidden="true">&times;</span></button>
        <a class="flyer-modal-link" href="https://example.com" target="_blank" rel="noopener">
          <img src="/photos/home/1020.jpeg" alt="flyer" />
        </a>
      </div>
    </div>
  `;
}

describe('flyer popup modal accessibility', () => {
  beforeEach(() => {
    vi.resetModules();
    sessionStorage.clear();
    renderModalMarkup();
  });

  it('never sets aria-hidden="true" on the modal while it still contains focusable controls', async () => {
    await import('../src/home.js');
    const modal = document.getElementById('flyerModal');

    // Modal auto-opens for a first-time visitor (no sessionStorage entry yet).
    expect(modal.getAttribute('aria-hidden')).not.toBe('true');

    modal.querySelector('.flyer-modal-close').click();

    // Immediately after close() runs (still mid fade-out transition), the close
    // button and link are still present in the DOM and must not be wrapped in
    // aria-hidden="true" -- that traps them in a focusable-but-hidden-from-AT state.
    expect(modal.getAttribute('aria-hidden')).not.toBe('true');
  });
});
