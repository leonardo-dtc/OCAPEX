// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { followTabs } from '../../src/scripts/follow-tabs';
import { initTabs } from '../../src/scripts/tabs';

const cleanups: (() => void)[] = [];
const mount = () => {
  window.matchMedia = (() => ({ matches: false })) as unknown as typeof window.matchMedia;
  document.body.innerHTML = `
    <div id="set"><div role="tablist">
      <button role="tab" aria-controls="a" aria-selected="true"></button><button role="tab" aria-controls="b" aria-selected="false"></button>
    </div><div id="a"></div><div id="b"></div></div>
    <div data-with="a"></div><div data-with="b"></div>`;
  const root = document.querySelector<HTMLElement>('#set')!;
  const parts = [...document.querySelectorAll<HTMLElement>('[data-with]')];
  return { root, parts, shown: () => parts.filter((p) => !p.hidden).map((p) => p.dataset.with) };
};
afterEach(() => {
  cleanups.splice(0).forEach((f) => f());
  document.body.innerHTML = '';
});

describe('parts of the page that go with a tab (scripts/follow-tabs.ts)', () => {
  it.each(['tabs first', 'tabs second'])('show only with their own panel (%s)', (order) => {
    const { root, parts, shown } = mount();
    const starts = [() => initTabs(root), () => followTabs(root, parts)];
    if (order === 'tabs second') starts.reverse();
    starts.forEach((f) => cleanups.push(f()));
    expect(shown()).toEqual(['a']);
    root.querySelectorAll<HTMLElement>('[role="tab"]')[1].click();
    expect(shown()).toEqual(['b']);
  });

  it('all show while the tabs have not started', () => {
    const { root, parts, shown } = mount();
    cleanups.push(followTabs(root, parts));
    expect(shown()).toEqual(['a', 'b']);
  });
});
