// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { deps, initMotion, shouldAnimate } from '../../src/scripts/motion';

const win = (reduce: boolean, connection?: { saveData: boolean }) =>
  ({
    matchMedia: (q: string) => ({ matches: reduce && q.includes('reduce') }),
    navigator: { connection },
  }) as unknown as Pick<Window, 'matchMedia' | 'navigator'>;

describe('shouldAnimate', () => {
  it('is false when reduced motion matches', () => {
    expect(shouldAnimate(win(true))).toBe(false);
  });
  it('is false when Save-Data is on', () => {
    expect(shouldAnimate(win(false, { saveData: true }))).toBe(false);
  });
  it('is true otherwise', () => {
    expect(shouldAnimate(win(false))).toBe(true);
    expect(shouldAnimate(win(false, { saveData: false }))).toBe(true);
  });
});

describe('initMotion', () => {
  it('does nothing and never loads gsap under reduced motion', async () => {
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce') })) as typeof window.matchMedia;
    document.body.innerHTML = '<p data-reveal>Hi</p><b data-count>70+</b>';
    const spy = vi.spyOn(deps, 'loadGsap');
    await initMotion(document);
    expect(spy).not.toHaveBeenCalled();
    expect(document.querySelectorAll('[style]').length).toBe(0);
  });
});

type Call = { target: unknown; vars: Record<string, any> };

type FakeTween = { progress: ReturnType<typeof vi.fn> };

/** Applies a from-tween's start state the way GSAP would: autoAlpha also sets visibility. */
function applyFrom(target: unknown, vars: Record<string, any>) {
  const list = target && typeof target === 'object' && 'length' in target ? Array.from(target as ArrayLike<unknown>) : [target];
  for (const el of list as Array<{ style?: CSSStyleDeclaration }>) {
    if (!el?.style) continue;
    if ('autoAlpha' in vars) {
      el.style.opacity = String(vars.autoAlpha);
      el.style.visibility = vars.autoAlpha === 0 ? 'hidden' : 'inherit';
    }
    if ('opacity' in vars) el.style.opacity = String(vars.opacity);
    if ('visibility' in vars) el.style.visibility = String(vars.visibility);
  }
}

function fakeGsap() {
  const froms: Call[] = [];
  const tos: Call[] = [];
  const tweens: FakeTween[] = [];
  let cb: (() => unknown) | undefined;
  let cleanup: unknown;
  const mm = {
    add: (_q: string, fn: () => unknown) => {
      cb = fn;
      cleanup = fn();
    },
    revert: () => {
      if (typeof cleanup === 'function') cleanup();
    },
  };
  const tween = () => {
    const t = { progress: vi.fn() };
    tweens.push(t);
    return t;
  };
  const gsap = {
    registerPlugin: () => {},
    matchMedia: () => mm,
    from: (target: unknown, vars: Record<string, any>) => {
      froms.push({ target, vars });
      applyFrom(target, vars);
      return tween();
    },
    to: (target: unknown, vars: Record<string, any>) => {
      tos.push({ target, vars });
      return tween();
    },
  };
  return { gsap, froms, tos, tweens, mm, getCb: () => cb };
}

function setMedia(reduce: boolean, saveData = false) {
  window.matchMedia = ((q: string) => ({ matches: reduce && q.includes('reduce') })) as typeof window.matchMedia;
  Object.defineProperty(window.navigator, 'connection', { value: { saveData }, configurable: true });
}

const HTML = `<h1 data-reveal>Hi</h1>
<ul data-reveal-group><li>a</li><li>b</li></ul>
<b id="c" data-count>$13,500+</b>`;

const origMatchMedia = window.matchMedia;

afterEach(() => {
  vi.restoreAllMocks();
  window.matchMedia = origMatchMedia;
  delete (window.navigator as any).connection;
  document.body.innerHTML = '';
});

describe('initMotion failure and gating', () => {
  it('resolves and leaves nothing hidden when loadGsap rejects', async () => {
    setMedia(false);
    document.body.innerHTML = HTML;
    vi.spyOn(deps, 'loadGsap').mockRejectedValue(new Error('chunk failed'));
    await expect(initMotion(document)).resolves.toBeUndefined();
    expect(document.querySelectorAll('[style]').length).toBe(0);
  });

  it('does not load gsap with Save-Data on', async () => {
    setMedia(false, true);
    document.body.innerHTML = HTML;
    const spy = vi.spyOn(deps, 'loadGsap');
    await initMotion(document);
    expect(spy).not.toHaveBeenCalled();
  });

  it('resolves and clears hidden props when setup throws midway', async () => {
    setMedia(false);
    document.body.innerHTML = HTML;
    const f = fakeGsap();
    (f.gsap as any).set = (targets: Iterable<HTMLElement>) =>
      Array.from(targets).forEach((t) => {
        t.style.removeProperty('opacity');
        if (!t.getAttribute('style')) t.removeAttribute('style');
      });
    f.gsap.from = (target: any) => {
      if (target?.style) target.style.opacity = '0';
      throw new Error('boom');
    };
    vi.spyOn(deps, 'loadGsap').mockResolvedValue({
      gsap: f.gsap,
      ScrollTrigger: {},
    } as any);
    await expect(initMotion(document)).resolves.toBeUndefined();
    expect(document.querySelectorAll('[style]').length).toBe(0);
  });
});

describe('initMotion failure reporting', () => {
  it('warns once and touches no existing inline style when loadGsap rejects', async () => {
    setMedia(false);
    document.body.innerHTML = HTML;
    const h1 = document.querySelector('h1') as HTMLElement;
    h1.style.opacity = '0.5';
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(deps, 'loadGsap').mockRejectedValue(new Error('chunk failed'));
    await initMotion(document);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toBe('[motion] disabled:');
    expect(h1.style.opacity).toBe('0.5');
  });

  it('resolves when matchMedia is missing', async () => {
    (window as any).matchMedia = undefined;
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(initMotion(document)).resolves.toBeUndefined();
  });
});

describe('initMotion animated path', () => {
  async function run() {
    setMedia(false);
    document.body.innerHTML = HTML;
    const f = fakeGsap();
    vi.spyOn(deps, 'loadGsap').mockResolvedValue({
      gsap: f.gsap,
      ScrollTrigger: {},
    } as any);
    await initMotion(document);
    return f;
  }

  it('tweens reveal, group and count with the brief values', async () => {
    const f = await run();
    const reveal = f.froms.find((c) => c.target === document.querySelector('h1'))!;
    expect(reveal.vars).toMatchObject({ y: 16, opacity: 0, duration: 0.65, ease: 'expo.out' });
    expect(reveal.vars.scrollTrigger.start).toBe('top 85%');

    const group = f.froms.find((c) => Array.isArray(c.target) && (c.target as Element[])[0]?.tagName === 'LI')!;
    expect(group.vars.stagger).toBe(0.07);
    expect(group.vars).toMatchObject({ y: 16, duration: 0.65, ease: 'expo.out' });
    expect(group.vars.scrollTrigger.start).toBe('top 85%');

    const count = f.tos[0];
    expect(count.vars.f).toBe(1);
    expect(count.vars).toMatchObject({ duration: 1.1, ease: 'power2.out' });
    expect(count.vars.scrollTrigger.start).toBe('top 85%');
    expect(count.vars.scrollTrigger.once).toBe(true);
  });

  it('prefills the counter: every digit is there from the first frame, the unreached ones faint', async () => {
    const f = await run();
    const el = document.getElementById('c')!;
    const faint = () => el.querySelector('.count__lead')?.textContent ?? '';
    // Armed as soon as motion runs, before it scrolls into view.
    expect(el.textContent).toBe('$00,000+');
    expect(faint()).toBe('00,000');
    const { vars } = f.tos[0];
    (f.tos[0].target as { f: number }).f = 0.5;
    vars.onUpdate();
    expect(el.textContent).toBe('$06,750+');
    expect(faint()).toBe('0');
    vars.onComplete();
    expect(el.textContent).toBe('$13,500+');
    expect(el.querySelector('.count__lead')).toBeNull();
  });

  it('restores the exact figure when the motion context reverts mid-count', async () => {
    const f = await run();
    const el = document.getElementById('c')!;
    (f.tos[0].target as { f: number }).f = 0.3;
    f.tos[0].vars.onUpdate();
    f.gsap.matchMedia().revert();
    expect(el.textContent).toBe('$13,500+');
  });
});

describe('initMotion keeps revealed content reachable (C1)', () => {
  const PAGE = `<div id="r" data-reveal><p>Claim, <a id="cite" href="#src">source</a></p></div>
<ul id="g" data-reveal-group><li><a id="g1" href="#a">a</a></li><li><a id="g2" href="#b">b</a></li></ul>
<p id="far" data-reveal><a id="other" href="#o">other</a></p>`;

  async function run() {
    setMedia(false);
    document.body.innerHTML = PAGE;
    const f = fakeGsap();
    vi.spyOn(deps, 'loadGsap').mockResolvedValue({
      gsap: f.gsap,
      ScrollTrigger: {},
    } as any);
    await initMotion(document);
    const tweenOf = (match: (t: unknown) => boolean) => f.tweens[f.froms.findIndex((c) => match(c.target))];
    return { f, tweenOf };
  }

  it('never gives a reveal or group target a visibility style', async () => {
    const { f } = await run();
    expect(f.froms.length).toBeGreaterThan(0);
    for (const c of f.froms) {
      expect(c.vars).not.toHaveProperty('autoAlpha');
      expect(c.vars).not.toHaveProperty('visibility');
    }
    const targets = document.querySelectorAll<HTMLElement>('[data-reveal], [data-reveal-group] > *');
    expect(targets.length).toBe(4);
    for (const el of targets) expect(el.style.visibility, el.outerHTML).toBe('');
    // The reveal still starts hidden, by opacity alone.
    expect(document.getElementById('r')!.style.opacity).toBe('0');
  });

  it('focusing a link inside a hidden reveal completes that reveal at once', async () => {
    const { f, tweenOf } = await run();
    document.getElementById('cite')!.focus();
    expect(document.activeElement?.id).toBe('cite');
    const reveal = tweenOf((t) => t === document.getElementById('r'));
    expect(reveal.progress).toHaveBeenCalledWith(1);
    // Only the reveal holding the focused link.
    const far = tweenOf((t) => t === document.getElementById('far'));
    expect(far.progress).not.toHaveBeenCalled();
    expect(f.tweens.filter((t) => t.progress.mock.calls.length > 0)).toEqual([reveal]);
  });

  it('focusing a link inside a reveal group completes the group', async () => {
    const { tweenOf } = await run();
    document.getElementById('g2')!.focus();
    const group = tweenOf((t) => Array.isArray(t) && (t as Element[]).includes(document.getElementById('g2')!.parentElement!));
    expect(group.progress).toHaveBeenCalledWith(1);
  });

  it('stops listening for focus once the motion context reverts', async () => {
    const { f, tweenOf } = await run();
    f.mm.revert();
    document.getElementById('cite')!.focus();
    expect(tweenOf((t) => t === document.getElementById('r')).progress).not.toHaveBeenCalled();
  });
});
