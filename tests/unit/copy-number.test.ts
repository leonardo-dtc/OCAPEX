// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initCopyNumbers, SAID } from '../../src/scripts/copy-number';

const mount = (writeText?: (s: string) => Promise<void>) => {
  Object.defineProperty(window.navigator, 'clipboard', { configurable: true, value: writeText && { writeText } });
  document.body.innerHTML = '<div><button type="button" data-copy="(786) 786-6003" hidden>Copy number</button><span role="status"></span></div>';
  initCopyNumbers(document);
  return { btn: document.querySelector('button')!, status: document.querySelector('[role="status"]')! };
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('initCopyNumbers', () => {
  it('copies the number, says so for a moment, then is ready again', async () => {
    const write = vi.fn(async () => {});
    const { btn, status } = mount(write);
    expect(btn.hidden).toBe(false);
    btn.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(write).toHaveBeenCalledWith('(786) 786-6003');
    expect(btn.dataset.state).toBe('done');
    expect(status.textContent).toBe('Number copied');
    await vi.advanceTimersByTimeAsync(SAID);
    expect(btn.dataset.state).toBeUndefined();
    expect(status.textContent).toBe('');
  });
  it('never says "Copied" when the browser refused', async () => {
    const { btn, status } = mount(async () => { throw new Error('NotAllowedError'); });
    btn.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(btn.dataset.state).toBe('failed');
    expect(status.textContent).toBe('The number could not be copied');
  });
  it('stays hidden where the browser cannot copy', () => {
    expect(mount(undefined).btn.hidden).toBe(true);
  });
});
