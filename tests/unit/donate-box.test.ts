// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { AMOUNT_ERROR, initDonate } from '../../src/scripts/donate';

const HTML = (processor = '') => `
<div id="give-form" ${processor ? `data-processor="${processor}"` : ''}>
  <input type="radio" name="amount" value="25"><input type="radio" name="amount" value="50" checked>
  <input id="give-other" type="text"><p id="give-error" hidden></p>
  <button type="button" id="give-btn">Give $50</button>
</div>
<dialog id="give-notice"><p>notice</p><button type="button" id="give-notice-close">Close</button></dialog>`;

function setup(processor = '') {
  document.body.innerHTML = HTML(processor);
  initDonate(document);
  const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
  return { btn: $('#give-btn'), other: $<HTMLInputElement>('#give-other'), err: $('#give-error'), notice: $('#give-notice'), radios: [...document.querySelectorAll<HTMLInputElement>('input[type=radio]')] };
}

afterEach(() => (document.body.innerHTML = ''));

describe('donation box script', () => {
  it('Give names the chosen amount, and selecting a radio clears the custom field', () => {
    const { btn, other, radios } = setup();
    other.value = '12.5';
    other.dispatchEvent(new Event('input'));
    expect(btn.textContent).toBe('Give $12.50');
    expect(radios.every((r) => !r.checked)).toBe(true);
    radios[0].checked = true;
    radios[0].dispatchEvent(new Event('change'));
    expect(other.value).toBe('');
    expect(btn.textContent).toBe('Give $25');
  });

  it('shows the inline error for an unreadable amount and does not open the notice', () => {
    const { btn, other, err, notice } = setup();
    other.value = '0';
    other.dispatchEvent(new Event('input'));
    btn.click();
    expect(err.hidden).toBe(false);
    expect(err.textContent).toBe(AMOUNT_ERROR);
    expect(other.getAttribute('aria-invalid')).toBe('true');
    expect(notice.hasAttribute('open')).toBe(false);
  });

  it('opens the notice when no processor is connected, and Close dismisses it', () => {
    const { btn, notice } = setup();
    btn.click();
    expect(notice.hasAttribute('open')).toBe(true);
    document.querySelector<HTMLElement>('#give-notice-close')!.click();
    expect(notice.hasAttribute('open')).toBe(false);
  });

  it('Enter in the custom field validates and opens the notice without submitting', () => {
    const { other, err, notice } = setup();
    const press = () => {
      const ev = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
      other.dispatchEvent(ev);
      return ev;
    };
    other.value = 'abc';
    other.dispatchEvent(new Event('input'));
    expect(press().defaultPrevented).toBe(true);
    expect(err.hidden).toBe(false);
    expect(notice.hasAttribute('open')).toBe(false);
    other.value = '40';
    other.dispatchEvent(new Event('input'));
    expect(press().defaultPrevented).toBe(true);
    expect(notice.hasAttribute('open')).toBe(true);
    expect(document.querySelector('form')).toBeNull();
  });
});
