import type { StateCode, VenueType } from '../data/types';
import {
  KIND_LABEL,
  kindsIn,
  kindsText,
  layoutKind,
  layoutMap,
  layoutYear,
  placeGroups,
  placeSays,
  yearCountText,
  type DotStatus,
  type KindLayout,
  type MapGeometry,
  type MapLayout,
  type Placed,
  type Region,
  type YearLayout,
} from '../lib/essay';
import { initDotTips, rove } from './dots';
import { deps, settleForCapture, shouldAnimate } from './motion';
import { syncSelect } from './select';

/**
 * The essay chart. The dots, labels and controls are in the HTML; this lays the dots out and moves
 * them between the three views (year, kind of place, map), blending from wherever they are. On the
 * map a place's dots slide into one, sized by its visits, which then speaks for the place.
 *
 * The years can also be built up from nothing: progress p runs from 0, where the stage is empty, to
 * 5, each whole step bringing in the dots that share a `k`. That happens once, when the chart is
 * first seen, and again on Replay; choosing a view at any point takes over. With reduced motion the
 * finished chart is simply there. Only transform and opacity move.
 */

/** How long the years take to build, in seconds. */
const BUILD = 2.8;

interface ModelDot {
  i: number;
  date: string;
  year: number;
  kind: VenueType;
  care: boolean;
  status: DotStatus;
  region: Region;
  pin: { x: number; y: number } | null;
  k: number;
  venue: string;
  city: string;
  state: StateCode;
}
interface Model { dots: ModelDot[]; geo: MapGeometry }
type View = 'year' | 'kind' | 'map';
interface Lab { el: HTMLElement; op: (p: number) => number; o: number; now: number; text?: (p: number) => string; shown?: string }
interface Pos { x: number; y: number; s: number; a: number }

const VIEW_P: Record<View, number> = { year: 5, kind: 6, map: 7 };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const IDLE = 'Hover over a dot to see the concert details. Click it to show every visit to the same place.';

const c01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
/** Stagger inside a 0..1 progress: the item at order o (0..1) starts later, and all finish by 1. */
const stag = (t: number, o: number, s: number) => c01(t * (1 + s) - s * o);
const shortDate = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}, ${iso.slice(0, 4)}`;

export function initEssay(root: HTMLElement): void {
  try {
    setup(root);
  } catch (error) {
    console.warn('[essay] disabled:', error);
    // Without its layout the picture is a pile of dots: hide it again, as without JavaScript.
    delete root.dataset.ready;
    root.dataset.off = '';
    const graphic = root.querySelector<HTMLElement>('.graphic');
    if (graphic) graphic.hidden = true;
  }
}

function setup(root: HTMLElement): void {
  const doc = root.ownerDocument;
  const win = doc.defaultView!;
  const q = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const model = JSON.parse(q('script[data-essay-model]').textContent ?? '{}') as Model;
  const dots = model.dots;
  const geo = model.geo;

  const graphic = q('.graphic');
  const stage = q('.g-stage');
  const dotsBox = q('.g-dots');
  const labelsBox = q('.g-labels');
  const mapBox = q('.g-map');
  const read = q('.g-read');
  const select = q<HTMLSelectElement>('select[data-place]');
  const replayBtn = q<HTMLButtonElement>('[data-replay]');
  const segBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('.seg button'));
  const notes = Array.from(root.querySelectorAll<HTMLElement>('.essay__note'));
  const els = Array.from(dotsBox.querySelectorAll<HTMLElement>('.dot-btn')).sort((a, b) => Number(a.dataset.i) - Number(b.dataset.i));
  if (els.length !== dots.length) throw new Error('dots and model disagree');
  els.forEach((el) => el.setAttribute('aria-pressed', 'false'));
  graphic.hidden = false;
  root.dataset.ready = '';
  const tips = initDotTips(doc);
  rove(dotsBox, { still: true });

  /* On the map a place is one dot. The dots of a place all stand on its spot; once there, only its lead
     shows. A place with one concert keeps saying that concert's date and name. */
  const leadOf: number[] = [];
  const own = els.map((el) => ({ when: el.dataset.when, title: el.dataset.title, place: el.dataset.place, note: el.dataset.note, label: el.getAttribute('aria-label') ?? '' }));
  const onMap = own.slice();
  for (const g of placeGroups(dots)) {
    const says = g.all.length > 1 ? placeSays(g.all.map((i) => dots[i])) : own[g.lead];
    for (const i of g.all) {
      leadOf[i] = g.lead;
      onMap[i] = says;
    }
  }
  const stageLabel = stage.getAttribute('aria-label') ?? '';
  const MAP_LABEL = 'Every place OCAPEX has played, one dot each, larger for more visits. Use the arrow keys to move between dots, and Enter to list the visits to that place or to clear them.';
  let asPlaces = false;
  /** What the dots say: each its own concert, or on the map its place. */
  function speak(places: boolean): void {
    if (places === asPlaces) return;
    asPlaces = places;
    stage.setAttribute('aria-label', places ? MAP_LABEL : stageLabel);
    els.forEach((el, i) => {
      const { label, ...says } = (places ? onMap : own)[i];
      Object.assign(el.dataset, says);
      el.setAttribute('aria-label', label);
    });
  }
  let merged = false;
  /** Leave only each place's lead to see, point at and reach with the keyboard, or bring all the dots back. */
  function merge(on: boolean): void {
    if (on === merged) return;
    merged = on;
    els.forEach((el, i) => {
      if (leadOf[i] === i) return;
      el.toggleAttribute('data-merged', on);
      if (on && el.tabIndex === 0) {
        el.tabIndex = -1;
        els[leadOf[i]].tabIndex = 0;
      }
    });
  }

  // Stagger orders: across all dots (oa), and inside the step that brings a dot in (o).
  const oa = dots.map((d) => (dots.length > 1 ? d.i / (dots.length - 1) : 0));
  const o = dots.map(() => 0);
  for (const k of new Set(dots.map((d) => d.k))) {
    const g = dots.filter((d) => d.k === k);
    g.forEach((d, j) => (o[d.i] = g.length > 1 ? j / (g.length - 1) : 0));
  }

  /* ---------------------------------------------------------------- labels */
  const labels: Lab[] = [];
  const mk = (cls: string, text: string, op: Lab['op'], el?: HTMLElement | null) => {
    const node = el ?? doc.createElement('div');
    if (!el) {
      node.className = `lab ${cls}`;
      node.textContent = text;
      labelsBox.appendChild(node);
    }
    const lb: Lab = { el: node, op, o: -1, now: 0 };
    labels.push(lb);
    return lb;
  };
  const pos = (lb: Lab, x: number, y: number) => {
    lb.el.style.left = `${x.toFixed(1)}px`;
    lb.el.style.top = `${y.toFixed(1)}px`;
  };
  const rect = (el: Element, r: { x: number; y: number; w: number; h: number }) => {
    const s = (el as HTMLElement).style;
    s.left = `${r.x.toFixed(1)}px`;
    s.top = `${r.y.toFixed(1)}px`;
    s.width = `${r.w.toFixed(1)}px`;
    s.height = `${r.h.toFixed(1)}px`;
  };
  const lead = (el: HTMLElement, x1: number, y1: number, x2: number, y2: number) => {
    el.style.left = `${x1.toFixed(1)}px`;
    el.style.top = `${y1.toFixed(1)}px`;
    el.style.width = `${Math.hypot(x2 - x1, y2 - y1).toFixed(1)}px`;
    el.style.transform = `rotate(${Math.atan2(y2 - y1, x2 - x1).toFixed(4)}rad)`;
  };

  const wYear = (p: number) => 1 - c01((p - 5.05) / 0.3);
  const wKind = (p: number) => c01((p - 5.6) / 0.35) * (1 - c01((p - 6.05) / 0.3));
  const wMap = (p: number) => c01((p - 6.55) / 0.4);
  const years = [...new Set(dots.map((d) => d.year))].sort((a, b) => a - b);
  const yearLists = years.map((y) => dots.filter((d) => d.year === y));
  const yearLab = years.map((y) => mk('lab-year', String(y), wYear));
  let narrow = false;
  const yearCount = yearLists.map((list) => {
    const k = Math.min(...list.map((d) => d.k));
    const lb = mk('lab-count', '', (p) => c01((p - (k - 1) - 0.45) / 0.4) * wYear(p));
    // The count follows the build: the last year leaves out the second state until it arrives.
    lb.text = (p) => yearCountText({
      played: list.filter((d) => d.status === 'played' && (d.k < 5 || p >= 4.55)).length,
      maybe: list.filter((d) => d.status === 'maybe').length,
      next: list.filter((d) => d.status === 'next').length,
    }, narrow);
    return lb;
  });
  const awayEl = labelsBox.querySelector<HTMLElement>('[data-lab="away"]');
  const awayWide = awayEl ? Array.from(awayEl.childNodes).map((n) => n.textContent ?? '').filter(Boolean) : [];
  const awayLab = awayEl ? mk('', '', (p) => c01((p - 4.5) / 0.35) * wYear(p), awayEl) : null;
  const kindKeys = layoutKind(dots, { w: 800, h: 600 }).rows.map((r) => r.kind);
  const kindLab = new Map(kindKeys.map((k) => [k, mk('lab-kind', KIND_LABEL[k][0], wKind)]));
  const kindCount = new Map(kindKeys.map((k) => [k, mk('lab-kcount', String(dots.filter((d) => d.kind === k).length), wKind)]));
  const panel = (name: string) => mk('', '', wMap, labelsBox.querySelector<HTMLElement>(`[data-lab="${name}"]`));
  const panelMain = panel('main');
  const panelInset = panel('inset');
  const panelMa = panel('ma');
  const insetWide = panelInset.el.textContent ?? '';
  // Name the two ends of the coast, the two enlarged towns, and the first town in Massachusetts: the next
  // ones are too close to it for a name each, and pointing at a dot says where it is.
  const flPinned = dots.filter((d) => d.region === 'fl' && d.pin).sort((a, b) => a.pin!.y - b.pin!.y);
  const ends = [flPinned[0], flPinned.at(-1)].filter((d): d is ModelDot => !!d && !!d.pin);
  const endLab = ends.map((d) => ({ d, lb: mk('lab-place is-left', d.city, wMap) }));
  const inEnlarged = (d: ModelDot) => !!d.pin && d.region === 'fl' && d.pin.x >= geo.enlarge.x && d.pin.x <= geo.enlarge.x + geo.enlarge.w && d.pin.y >= geo.enlarge.y && d.pin.y <= geo.enlarge.y + geo.enlarge.h;
  const towns = ['Delray Beach', 'Boca Raton'].map((city) => {
    const ys = dots.filter((d) => d.city === city && inEnlarged(d)).map((d) => d.pin!.y);
    return ys.length ? { y: ys.reduce((a, b) => a + b, 0) / ys.length, lb: mk('lab-place', city, wMap) } : null;
  }).filter((t): t is { y: number; lb: Lab } => !!t);
  const maFirst = dots.filter((d) => d.region === 'ma' && d.pin).sort((a, b) => a.date.localeCompare(b.date))[0];
  const maTown = maFirst && { d: maFirst, lb: mk('lab-place is-left', maFirst.city, wMap) };
  const off = dots.filter((d) => !d.pin);
  const trayLab = off.length ? mk('lab-note', 'no mapped location', wMap) : null;
  labels.push({ el: mapBox, op: wMap, o: -1, now: 0 });
  const [mMain, mInset, mMa] = ['.m-main', '.m-inset', '.m-ma'].map((s) => mapBox.querySelector<SVGSVGElement>(s)!);
  const frame = mapBox.querySelector<HTMLElement>('.m-frame')!;
  const [lead1, lead2] = Array.from(mapBox.querySelectorAll<HTMLElement>('.m-lead'));

  /* ---------------------------------------------------------------- layout */
  let L: { D: number; year: YearLayout; kind: KindLayout; map: MapLayout } | null = null;
  function layout(): void {
    const box = { w: stage.clientWidth, h: stage.clientHeight };
    if (!box.w || !box.h) return;
    const year = layoutYear(dots, box);
    const kind = layoutKind(dots, box, year.pitch);
    const map = layoutMap(dots, box, geo);
    const D = year.pitch * 0.8;
    narrow = year.narrow;

    year.columns.forEach((c, yi) => {
      yearLab[yi].el.textContent = narrow ? `’${String(c.year).slice(2)}` : String(c.year);
      pos(yearLab[yi], c.cx, c.baseY + 10);
      pos(yearCount[yi], c.cx, c.topY - 6);
      yearCount[yi].shown = undefined;
    });
    if (awayLab && year.note) {
      // The state is always spelled out (chapter names are exact); a phone gets it smaller.
      awayLab.el.replaceChildren(...awayWide.map((t) => Object.assign(doc.createElement('span'), { textContent: t })));
      awayLab.el.querySelectorAll('span').forEach((s) => (s.style.display = 'block'));
      awayLab.el.classList.toggle('is-narrow', narrow);
      pos(awayLab, year.note.x, year.note.y);
      awayLab.el.style.setProperty('--lead', `${Math.max(6, year.note.x - 4 - year.note.fromX).toFixed(1)}px`);
    }
    for (const row of kind.rows) {
      const lb = kindLab.get(row.kind)!;
      lb.el.textContent = KIND_LABEL[row.kind][narrow ? 1 : 0];
      pos(lb, kind.labelX - 12, row.cy);
      pos(kindCount.get(row.kind)!, row.countX, row.countY);
    }
    rect(mMain, map.main);
    rect(mInset, map.inset);
    rect(mMa, map.ma);
    rect(frame, map.frame);
    lead(lead1, map.frame.x + map.frame.w, map.frame.y, map.inset.x, map.inset.y);
    lead(lead2, map.frame.x + map.frame.w, map.frame.y + map.frame.h, map.inset.x, map.inset.y + map.inset.h);
    const above = narrow ? 15 : 20;
    pos(panelMain, map.main.x, Math.max(0, map.main.y - above));
    pos(panelInset, map.inset.x, map.inset.y - above);
    pos(panelMa, map.ma.x, map.ma.y - above);
    panelInset.el.textContent = narrow ? panelInset.el.dataset.narrow ?? insetWide : insetWide;
    [panelInset, panelMa].forEach((lb) => (lb.el.style.maxWidth = `${(stage.clientWidth - map.inset.x).toFixed(0)}px`));
    const dm = map.dot;
    endLab.forEach(({ d, lb }) => {
      const [x, y] = map.at('fl', d.pin!.x, d.pin!.y);
      // Clear of its own dot and of any beside it.
      const beside = map.dots.filter((p, i) => dots[i].region === 'fl' && Math.abs(p.y - y) < p.r + dm / 2 && x - p.x < dm * 4 && x - p.x > -dm);
      pos(lb, Math.min(x - dm / 2, ...beside.map((p) => p.x - p.r)) - 6, y);
      lb.el.style.display = narrow ? 'none' : '';
    });
    towns.forEach(({ y, lb }) => {
      const [x, yy] = map.at('fl', geo.enlarge.x + geo.enlarge.w * 0.73, y);
      pos(lb, x, yy);
      lb.el.style.display = narrow ? 'none' : ''; // the panel's own label names them on a phone
    });
    if (maTown) {
      const p = map.dots[maTown.d.i];
      pos(maTown.lb, p.x - p.r - 6, p.y);
    }
    if (trayLab && map.tray) {
      trayLab.el.style.maxWidth = narrow ? '4em' : '6.5em'; // on a phone the coast is close beside it
      pos(trayLab, map.tray.x - dm / 2, map.tray.y + dm * 0.8);
    }
    labels.forEach((lb) => (lb.o = -1));
    stage.style.setProperty('--d', `${D.toFixed(2)}px`);
    L = { D, year, kind, map };
  }

  /* ---------------------------------------------------------------- render */
  const st = { p: VIEW_P.year, g: 1 };
  /** building: the years are arriving, and st.p says how far. Otherwise the dots rest in `free`. */
  let mode: 'build' | 'free' = 'free';
  let free: View = 'year';
  let snap: { d: Pos[]; l: number[] } | null = null;
  let animate = false;
  const cur: Pos[] = dots.map(() => ({ x: 0, y: 0, s: 1, a: 1 }));
  const shownS: number[] = dots.map(() => 1);
  const at = (p: Placed, D: number): Pos => ({ x: p.x, y: p.y, s: (2 * p.r) / D, a: 1 });

  /** A dot while the years build: in its place, scaled up from nothing when its turn comes. */
  function fromP(i: number, p: number): Pos {
    const { k } = dots[i];
    const a = p >= k ? 1 : p <= k - 1 ? 0 : backOut(stag(c01((p - (k - 1) - 0.1) / 0.8), o[i], 0.7));
    return { ...at(L!.year.dots[i], L!.D), a: Math.max(0, a) };
  }

  function render(): void {
    if (!L) return;
    const { D } = L;
    const blending = st.g < 1 && snap;
    const pEff = mode === 'build' ? st.p : VIEW_P[free];
    for (let i = 0; i < dots.length; i++) {
      let t = mode === 'build' ? fromP(i, st.p) : at(L[free].dots[i], D);
      if (blending) {
        const k = inOut(stag(st.g, oa[i], 0.45));
        const s0 = snap!.d[i];
        t = { x: lerp(s0.x, t.x, k), y: lerp(s0.y, t.y, k), s: lerp(s0.s, t.s, k), a: lerp(s0.a, t.a, k) };
      }
      cur[i] = t;
      const el = els[i];
      el.style.transform = `translate(${(t.x - D / 2).toFixed(2)}px,${(t.y - D / 2).toFixed(2)}px) scale(${(t.s * t.a).toFixed(4)})`;
      if (Math.abs(t.s - shownS[i]) > 0.004) {
        shownS[i] = t.s;
        el.style.setProperty('--s', t.s.toFixed(3));
      }
    }
    labels.forEach((lb, j) => {
      let v = lb.op(pEff);
      if (blending) v = lerp(snap!.l[j], v, st.g);
      v = Math.round(v * 100) / 100;
      lb.now = v;
      if (v !== lb.o) {
        lb.o = v;
        lb.el.style.opacity = String(v);
      }
      if (lb.text) {
        const txt = lb.text(pEff);
        if (txt !== lb.shown) {
          lb.shown = txt;
          lb.el.textContent = txt;
        }
      }
    });
    // The tooltip rides along with its dot.
    const tipDot = tips.current();
    if (tipDot && dotsBox.contains(tipDot)) tips.follow();
    const v: View = mode === 'free' ? free : 'year';
    speak(v === 'map');
    merge(v === 'map' && !blending);
    segBtns.forEach((b) => {
      const on = String(b.dataset.view === v);
      if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on);
    });
    notes.forEach((n) => {
      const off = n.dataset.note !== v;
      if (n.hidden !== off) n.hidden = off;
    });
  }
  const takeSnap = () => ({ d: cur.map((c) => ({ ...c })), l: labels.map((lb) => lb.now) });

  /* -------------------------------------------------------- the controls */
  let tween: { blend: (duration: number) => void; replay: () => void; stop: () => void } | null = null;

  function setView(v: View, duration = 1.15): void {
    snap = takeSnap();
    mode = 'free';
    free = v;
    if (animate && tween) tween.blend(duration);
    else {
      st.g = 1;
      render();
    }
  }
  segBtns.forEach((b) => b.addEventListener('click', () => setView(b.dataset.view as View)));
  replayBtn.addEventListener('click', () => tween?.replay());

  /** What the panel under the picture says now; new words fade in rather than jump. */
  function fill(...nodes: HTMLElement[]): void {
    read.replaceChildren(...nodes);
    if (!shouldAnimate(win)) return;
    for (const n of nodes) n.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
  }

  let sel: string | null = null;
  function selectPlace(name: string | null): void {
    sel = name || null;
    dotsBox.classList.toggle('has-sel', !!sel);
    els.forEach((el, i) => {
      const on = !!sel && dots[i].venue === sel;
      el.classList.toggle('is-sel', on);
      el.setAttribute('aria-pressed', String(on));
    });
    select.value = sel && [...select.options].some((op) => op.value === sel) ? sel : '';
    syncSelect(select);
    if (!sel) {
      const p = doc.createElement('p');
      p.className = 'g-read__idle';
      p.textContent = IDLE;
      fill(p);
      return;
    }
    const all = dots.filter((d) => d.venue === sel);
    const done = all.filter((d) => d.status === 'played').length;
    const e0 = all[0];
    const clear = Object.assign(doc.createElement('button'), { type: 'button', className: 'rd-clear', textContent: 'Clear' });
    clear.addEventListener('click', () => {
      // The button goes with the list it cleared: hand the focus back to the place's dot.
      const back = els.find((el, i) => dots[i].venue === name && !el.hasAttribute('data-merged'));
      const held = doc.activeElement === clear;
      selectPlace(null);
      if (held) back?.focus({ preventScroll: true });
    });
    const h = Object.assign(doc.createElement('h4'), { textContent: sel });
    const meta = Object.assign(doc.createElement('span'), {
      className: 'rd-meta',
      textContent: `${e0.city}${e0.state === 'MA' ? ', Massachusetts' : ''}. ${kindsText(kindsIn(all))}. ${done} ${done === 1 ? 'concert' : 'concerts'} played${all.length > done ? `, ${all.length - done} not yet` : ''}.`,
    });
    const ul = Object.assign(doc.createElement('ul'), { className: 'rd-list' });
    for (const d of all) {
      const li = doc.createElement('li');
      li.textContent = shortDate(d.date);
      const note = d.status === 'next' ? 'planned' : d.status === 'maybe' ? 'still to be confirmed' : '';
      if (note) li.appendChild(Object.assign(doc.createElement('em'), { textContent: ` (${note})` }));
      ul.appendChild(li);
    }
    fill(clear, h, meta, ul);
  }
  select.addEventListener('change', () => selectPlace(select.value));
  // A dot chooses its place; a dot of the chosen place, or the empty stage, lets it go.
  stage.addEventListener('click', (ev) => {
    const el = (ev.target as Element).closest<HTMLElement>('.dot-btn');
    const venue = el ? dots[Number(el.dataset.i)].venue : null;
    if (venue === null && !sel) return;
    const off = venue === null || venue === sel;
    selectPlace(off ? null : venue);
    // Under a mouse or the keyboard the dot is still pointed at; a finger has gone.
    if (off && (ev as PointerEvent).pointerType === 'touch') tips.hide();
  });
  stage.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && sel) selectPlace(null);
  });
  // A keyboard reader who reaches the dots before the years have arrived gets the whole chart at
  // once: a dot that has not arrived is scaled to nothing, so it would hold focus invisibly.
  dotsBox.addEventListener('focusin', () => {
    if (mode === 'build') setView('year', 0.35);
  });

  // With motion the stage starts empty and waits to be seen; without it the chart is already whole.
  const build = shouldAnimate(win);
  if (build) {
    mode = 'build';
    st.p = 0;
  }
  layout();
  render();
  const relayout = () => {
    layout();
    render();
  };
  if (typeof win.ResizeObserver === 'function') new win.ResizeObserver(relayout).observe(stage);
  else win.addEventListener('resize', relayout);

  /* ---------------------------------------------------------------- motion */
  const whole = () => {
    animate = false;
    replayBtn.hidden = true;
    mode = 'free';
    st.g = 1;
    render();
  };
  if (!build) return;
  void (async () => {
    try {
      const { gsap } = await deps.loadGsap();
      settleForCapture(gsap, win);
      tween = {
        blend: (duration) => {
          gsap.killTweensOf(st);
          st.g = 0;
          gsap.to(st, { g: 1, duration, ease: 'none', onUpdate: render });
        },
        replay: () => {
          if (!animate) return;
          snap = takeSnap();
          mode = 'build';
          gsap.killTweensOf(st);
          st.g = 0;
          st.p = 0;
          gsap.to(st, { g: 1, duration: 0.35, ease: 'none' });
          gsap.to(st, {
            p: VIEW_P.year, duration: BUILD, ease: 'none', onUpdate: render,
            onComplete: () => {
              mode = 'free';
              free = 'year';
              st.g = 1;
              render();
            },
          });
        },
        stop: () => gsap.killTweensOf(st),
      };
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        animate = true;
        replayBtn.hidden = false;
        return () => {
          tween?.stop();
          whole();
        };
      });
      // The first time a good part of the stage is on screen, the years build.
      if (typeof win.IntersectionObserver !== 'function') return whole();
      const seen = new win.IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        seen.disconnect();
        if (mode === 'build') tween?.replay();
      }, { threshold: 0.4 });
      seen.observe(stage);
    } catch (error) {
      console.warn('[essay] motion disabled:', error);
      whole();
    }
  })();
}
