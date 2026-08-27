import { beforeEach, describe, expect, it, vi } from 'vitest';

function renderMarkup() {
  document.body.innerHTML = `
    <button type="button" data-modal-target="bioModalLeonardo">Read story</button>
    <div class="bio-modal" id="bioModalLeonardo">
      <div class="bio-modal-overlay"></div>
      <div class="bio-modal-panel" role="dialog" aria-modal="true" aria-labelledby="bioModalLeonardoName">
        <button type="button" class="bio-modal-close" aria-label="Close"><span aria-hidden="true">&times;</span></button>
        <h2 id="bioModalLeonardoName">Leonardo Carvalho</h2>
      </div>
    </div>
  `;
}

describe('team bio modal accessibility', () => {
  beforeEach(() => {
    vi.resetModules();
    renderMarkup();
  });

  it('never sets aria-hidden="true" on a modal that still contains focusable controls', async () => {
    await import('../src/team.js');
    const modal = document.getElementById('bioModalLeonardo');

    document.querySelector('[data-modal-target]').click();
    expect(modal.getAttribute('aria-hidden')).not.toBe('true');

    modal.querySelector('.bio-modal-close').click();
    expect(modal.getAttribute('aria-hidden')).not.toBe('true');
  });
});
