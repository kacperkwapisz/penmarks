// penmarks core: the drawing and layout shared by the plain-JS version
// (index.js) and the React components (react.js). Drawing of highlights,
// marks and brackets is done by Rough Notation (MIT, https://roughnotation.com).

import { annotate } from 'rough-notation';
import type { RoughAnnotation, RoughAnnotationType, RoughPadding } from 'rough-notation/lib/model';

export type MarkType = Exclude<RoughAnnotationType, 'bracket'>;

/** Per-mark settings. Anything left out comes from the options. */
export interface MarkSpec {
  type?: MarkType;
  color?: string;
  strokeWidth?: number;
  padding?: RoughPadding;
  iterations?: number;
  /** Drawing time in ms. */
  duration?: number;
}

export type Options = typeof DEFAULTS;
export type NoteLayout = 'side' | 'below';
type Cleanup = () => void;


// Timings, padding and colours follow benji.org's notes.
export const DEFAULTS: {
  highlightColor: string;
  markColors: string[];
  bracketColor: string;
  bracketStrokeWidth: number;
  markStrokeWidth: number;
  bracketDuration: number;
  highlightDuration: number;
  markDuration: number;
  wide: number;
  gap: number;
  noteWidth: number;
  minNoteWidth: number;
  edge: number;
  threshold: number;
  noteDelay: number;
  animate: boolean;
} = {
  highlightColor: '#ffd43b',
  // Single marks without data-color take one of these, picked by text length.
  markColors: ['rgb(255,0,170)', 'rgb(0,255,170)', 'rgb(255,170,0)', 'rgb(0,170,255)', 'rgb(170,0,255)', 'rgb(170,255,0)'],
  bracketColor: 'currentColor',
  bracketStrokeWidth: 1,
  markStrokeWidth: 1.5,
  bracketDuration: 800,
  highlightDuration: 700,
  markDuration: 2000,
  // Window width above which marks get wide padding, in px.
  wide: 1080,
  // Space between the text and a side note, in px.
  gap: 32,
  // Widest a side note gets, in px.
  noteWidth: 256,
  // Narrowest a side note may get before it moves under the text, in px.
  minNoteWidth: 150,
  // Space kept between a side note and the edge of the window, in px.
  edge: 16,
  // Share of an element that must be on screen before it draws (0 = any of it).
  threshold: 0,
  // How long the handwritten note waits after the bracket starts, in ms.
  noteDelay: 550,
  animate: true,
};

const STYLE_ID = 'penmarks-style';

const CSS = `
:where([data-note]) { position: relative; }
:where(mark[data-mark]) { background: none; color: inherit; }
:where(.pm-mark) { position: relative; }
/* Rough Notation sizes its layer 100px square; the drawing overflows it anyway,
   and near the right edge the box itself would make the page scroll sideways. */
:where(.pm-mark) > svg.rough-annotation { width: 0 !important; height: 0 !important; }
:where(.pm-note) {
  font-family: var(--pm-font, "Biro Script Plus", "BiroScriptPlus", "Caveat", cursive);
  font-feature-settings: "ss03" on;
  font-size: var(--pm-font-size, 1.375rem);
  line-height: 0.95;
  letter-spacing: -0.0025rem;
  color: var(--pm-color, #4a4a4a);
  text-wrap: balance;
  user-select: none;
  opacity: 0;
  transition: opacity 400ms ease-out;
}
:where(.pm-note.pm-shown) { opacity: 1; }
:where([data-note-layout="side"] > .pm-note) {
  position: absolute;
  top: 50%;
  left: calc(100% + var(--pm-gap));
  width: var(--pm-note-w);
  transform: translateY(-50%);
  text-align: left;
}
:where([data-note-layout="below"] > .pm-note) {
  position: relative;
  padding-top: 1.5rem;
  margin: 0 auto;
  max-width: var(--pm-note-w);
  text-align: center;
}

:where([data-callouts], .pm-callouts) { position: relative; }
:where(.pm-callouts) { counter-reset: pm-callout; }
:where(.pm-ink) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
:where(.pm-ink path) {
  fill: none;
  stroke: var(--pm-ink, #e8345c);
  stroke-width: 1.15;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
}
:where(.pm-ink path[data-lead]) { stroke-width: 0.85; stroke-opacity: 0.6; }
:where([data-on] .pm-ink path) {
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 0.6s cubic-bezier(0.4, 0, 0.2, 1) calc(var(--i) * 0.45s + 0.55s);
}
:where([data-on] .pm-ink path[data-lead]) {
  transition-duration: 0.3s;
  transition-delay: calc(var(--i) * 0.45s + 0.25s);
}
:where(.pm-callout-label) {
  position: absolute;
  left: calc(var(--pm-frame-right, 100%) + 22px + var(--dx, 0px));
  white-space: nowrap;
  transform: rotate(var(--tilt, 0deg));
  transform-origin: 0 12px;
  font-family: var(--pm-font, "Biro Script Plus", "BiroScriptPlus", "Caveat", cursive);
  font-feature-settings: "ss03" on;
  font-size: 1.3rem;
  line-height: 1.1;
  color: var(--pm-ink, #e8345c);
  user-select: none;
  counter-increment: pm-callout;
  opacity: 0;
}
:where([data-on] > .pm-callout-label) {
  opacity: 1;
  transition: opacity 0.35s ease calc(var(--i) * 0.45s + 0.15s);
}
:where([data-callout-layout="below"] .pm-ink path[data-lead]) { display: none; }
:where([data-callout-layout="below"] > .pm-callout-label) {
  position: static;
  display: block;
  margin-top: 0.35rem;
  font-size: 1.15rem;
  transform: none;
}
/* Below the figure, labels are numbered to match the numbers by the loops. */
:where([data-callout-layout="below"] > .pm-callout-label)::before {
  content: counter(pm-callout);
  display: inline-block;
  min-width: 1.1em;
}
:where(.pm-ink text) {
  font-family: var(--pm-font, "Biro Script Plus", "BiroScriptPlus", "Caveat", cursive);
  font-feature-settings: "ss03" on;
  font-size: 1.15rem;
  fill: var(--pm-ink, #e8345c);
  text-anchor: end;
  opacity: 0;
}
:where([data-on] .pm-ink text) {
  opacity: 1;
  transition: opacity 0.35s ease calc(var(--i) * 0.45s + 0.55s);
}
:where(.pm-still, .pm-still *) { transition: none !important; }
`;

export function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.prepend(style);
}


export function resolveOptions(options: Partial<Options> = {}): Options {
  const o = { ...DEFAULTS, ...options };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) o.animate = false;
  return o;
}

// Calls back whenever web fonts finish loading, because a new font moves text.
export function onFontsLoaded(callback: () => void): Cleanup {
  const fonts = typeof document === 'undefined' ? undefined : document.fonts;
  if (!fonts?.addEventListener) return () => {};
  fonts.addEventListener('loadingdone', callback);
  return () => fonts.removeEventListener('loadingdone', callback);
}

// Calls back once, the first time the element is on screen.
export function whenVisible(el: Element, callback: () => void, observerOptions?: IntersectionObserverInit): Cleanup {
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    callback();
  }, observerOptions);
  io.observe(el);
  return () => io.disconnect();
}

// ---- Marks: highlight, underline, circle, box, strike-through, crossed-off.

export function markPadding(o: Options): [number, number] {
  return window.innerWidth > o.wide ? [4, 6] : [6, 4];
}

export function markConfig(spec: MarkSpec, text: string, o: Options) {
  const type = spec.type || 'highlight';
  const isHighlight = type === 'highlight';
  const palette = o.markColors;
  return {
    type,
    multiline: true,
    color: spec.color || (isHighlight ? o.highlightColor : palette[text.length % palette.length]),
    strokeWidth: spec.strokeWidth || o.markStrokeWidth,
    padding: spec.padding ?? markPadding(o),
    iterations: spec.iterations || 2,
    animationDuration: spec.duration || (isHighlight ? o.highlightDuration : o.markDuration),
    animate: o.animate,
  };
}

// Draws a mark when it scrolls into view. The element must sit inside a
// .pm-mark span, so the drawing moves with the text when the page reflows.
export function attachMark(el: HTMLElement, spec: MarkSpec, o: Options): Cleanup {
  const mark = annotate(el, markConfig(spec, el.textContent, o));
  const stop = whenVisible(el, () => mark.show(), { threshold: o.threshold });

  // Rough Notation only watches the window and the mark itself, and inline
  // marks don't report size changes, so watch the paragraph around it too.
  const block = el.parentElement?.parentElement;
  const redraw = () => {
    if (mark.isShowing()) mark.show();
  };
  const ro = new ResizeObserver(redraw);
  if (block) ro.observe(block);
  const stopFonts = onFontsLoaded(redraw);

  let padding = JSON.stringify(markPadding(o));
  const onResize = () => {
    if (spec.padding != null) return;
    const next = markPadding(o);
    if (JSON.stringify(next) === padding) return;
    padding = JSON.stringify(next);
    mark.padding = next;
  };
  window.addEventListener('resize', onResize);

  return () => {
    stop();
    ro.disconnect();
    stopFonts();
    window.removeEventListener('resize', onResize);
    mark.remove();
  };
}

// ---- Notes: a bracket beside or under a block, with a handwritten note.

// Puts the note beside the text when it fits in the window, under it otherwise.
export function chooseNoteLayout(wrapper: HTMLElement, o: Options): NoteLayout {
  const rect = wrapper.getBoundingClientRect();
  const viewport = document.documentElement.clientWidth;
  const room = viewport - o.edge - (rect.right + o.gap);
  const side = room >= o.minNoteWidth;
  const width = side ? Math.min(o.noteWidth, room) : Math.min(o.noteWidth * 1.25, rect.width);
  wrapper.style.setProperty('--pm-gap', `${o.gap}px`);
  wrapper.style.setProperty('--pm-note-w', `${Math.floor(width)}px`);
  const layout = side ? 'side' : 'below';
  wrapper.dataset.noteLayout = layout;
  return layout;
}

export function createBracket(body: HTMLElement, layout: NoteLayout, o: Options): RoughAnnotation {
  const side = layout === 'side';
  return annotate(body, {
    type: 'bracket',
    brackets: side ? ['right'] : ['bottom'],
    color: o.bracketColor,
    strokeWidth: o.bracketStrokeWidth,
    padding: side ? [4, 6] : [6, 4],
    animationDuration: o.bracketDuration,
    animate: o.animate,
  });
}

// Expects a [data-note] wrapper holding .pm-body (the text) and .pm-note.
export interface NoteParts {
  /** The [data-note] element. */
  wrapper: HTMLElement;
  /** The .pm-body element around the annotated text. */
  body: HTMLElement;
  /** The .pm-note element with the handwriting. */
  note: HTMLElement;
}

export function attachNote({ wrapper, body, note }: NoteParts, o: Options): Cleanup {
  let layout = chooseNoteLayout(wrapper, o);
  let bracket: RoughAnnotation | null = null;
  let shown = false;

  const draw = () => {
    bracket?.remove();
    bracket = createBracket(body, layout, o);
    bracket.show();
  };

  const stop = whenVisible(
    wrapper,
    () => {
      shown = true;
      draw();
      note.style.transitionDelay = o.animate ? `${o.noteDelay}ms` : '0ms';
      note.classList.add('pm-shown');
    },
    { threshold: o.threshold },
  );

  // Draws the bracket again, animated, when the text changes height.
  let height = body.offsetHeight;
  const ro = new ResizeObserver(() => {
    const next = body.offsetHeight;
    if (next === height) return;
    height = next;
    if (bracket?.isShowing()) {
      bracket.hide();
      bracket.show();
    }
  });
  ro.observe(body);

  // Moves the note between the margin and below the text as the window changes.
  let frame = 0;
  const onResize = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const before = layout;
      layout = chooseNoteLayout(wrapper, o);
      if (layout !== before && shown) draw();
    });
  };
  window.addEventListener('resize', onResize);

  return () => {
    stop();
    ro.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', onResize);
    bracket?.remove();
  };
}

// ---- Callouts: hand-drawn loops around parts of a figure, each with a
// leader line to a handwritten label beside it. Shapes follow benji.org.

const fmt = (n: number) => n.toFixed(1);

// Two sine waves, so every loop and line wobbles a little differently.
export function wobble(seed: number): (t: number) => number {
  return (t) => 0.9 * Math.sin(9 * t + seed) + 0.5 * Math.sin(23 * t + 2.3 * seed);
}

// Joins points with quadratic curves through their midpoints.
type Point = [number, number];

export function smoothPath(points: Point[]): string {
  let d = `M${fmt(points[0][0])},${fmt(points[0][1])}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const [nx, ny] = points[i + 1];
    d += ` Q${fmt(x)},${fmt(y)} ${fmt((x + nx) / 2)},${fmt((y + ny) / 2)}`;
  }
  const [lx, ly] = points[points.length - 1];
  return `${d} L${fmt(lx)},${fmt(ly)}`;
}

// Fixed per-label randomness: a small sideways offset, a gap and a tilt.
export function jitter(i: number): { dx: number; dy: number; tilt: number } {
  const rand = (k: number) => {
    const v = 43758.5453 * Math.sin(12.9898 * i + 78.233 * k);
    return v - Math.floor(v);
  };
  return {
    dx: Math.round(14 * rand(1)),
    dy: Math.round(7 * rand(2)),
    tilt: +((rand(3) - 0.5) * 2.4).toFixed(2),
  };
}

// A squarish ellipse that goes round a little more than once, so its ends
// overlap the way a pen loop does.
export function loopPath(cx: number, cy: number, rx: number, ry: number, seed: number): string {
  const noise = wobble(seed);
  const points: Point[] = [];
  for (let k = 0; k <= 64; k++) {
    const t = k / 64;
    const angle = t * Math.PI * 2.18 + seed;
    const grow = 1 + 0.07 * t + 0.025 * (1 + Math.sin(7 * t + 3 * seed));
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    points.push([
      cx + Math.sign(c) * Math.abs(c) ** 0.6 * (rx * grow + Math.abs(noise(t))),
      cy + Math.sign(s) * Math.abs(s) ** 0.6 * (ry * grow + Math.abs(noise(t + 0.5))),
    ]);
  }
  return smoothPath(points);
}

// A bowed line from the label to just outside the loop, ending in a hook.
export function leadPath(
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
): string {
  const angle = Math.atan2((y0 - cy) / ry, (x0 - cx) / rx);
  const ex = cx + Math.cos(angle) * rx * 1.12;
  const ey = cy + Math.sin(angle) * ry * 1.12;
  const dx = ex - x0;
  const dy = ey - y0;
  const len = Math.hypot(dx, dy) || 1;
  const bow = Math.min(0.2 * len, 26) * (dy > 0 ? 1 : -1);
  const qx = x0 + dx / 2 - (dy / len) * bow;
  const qy = y0 + dy / 2 + (dx / len) * bow;
  const noise = wobble(seed);
  const steps = Math.max(8, Math.round(len / 12));
  const points: Point[] = [];
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
    const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * qx + t * t * ex;
    const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * qy + t * t * ey;
    const shake = noise(t) * Math.sin(Math.PI * t) * 0.8;
    points.push([x - (dy / len) * shake, y + (dx / len) * shake]);
  }
  const [lx, ly] = points[points.length - 1];
  const [px, py] = points[points.length - 2];
  const hx = lx - px;
  const hy = ly - py;
  const hl = Math.hypot(hx, hy) || 1;
  points.push([lx + (hx / hl) * 5 - (hy / hl) * 2.5, ly + (hy / hl) * 5 + (hx / hl) * 2.5]);
  return smoothPath(points);
}

// CSS variables for a callout label's fixed tilt and offset.
export function labelStyle(i: number): Record<string, string | number> {
  const j = jitter(i);
  return { '--i': i, '--dx': `${j.dx}px`, '--tilt': `${j.tilt}deg` };
}

let calloutCount = 0;

// Puts labels beside the figure when the widest fits in the window.
interface CalloutFrame {
  /** The .pm-callouts element around the figure and its labels. */
  container: HTMLElement;
  /** The figure itself ([data-callouts]). */
  frame: HTMLElement;
  /** The svg.pm-ink drawing layer inside the figure. */
  svg: SVGSVGElement;
}

interface CalloutDrawing extends CalloutFrame {
  id: string;
  targets: HTMLElement[];
  labels: (HTMLElement | null | undefined)[];
}

interface Region {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export function chooseCalloutLayout(c: CalloutDrawing, o: Options): NoteLayout {
  c.container.dataset.calloutLayout = 'side';
  const widest = Math.max(0, ...c.labels.map((l) => (l?.offsetWidth ?? 0) + 22 + 14));
  const room = document.documentElement.clientWidth - o.edge - c.frame.getBoundingClientRect().right;
  const layout = room >= widest ? 'side' : 'below';
  c.container.dataset.calloutLayout = layout;
  return layout;
}

export function drawCallouts(c: CalloutDrawing, o: Options): void {
  // Wait until every callout has its label (React renders labels a pass later).
  if (!c.targets.length || c.labels.length !== c.targets.length || c.labels.some((l) => !l)) return;
  const layout = chooseCalloutLayout(c, o);
  const W = c.frame.clientWidth;
  const H = c.frame.clientHeight;
  const frameRect = c.frame.getBoundingClientRect();
  // The drawing layer starts inside the figure's border.
  const originX = frameRect.left + c.frame.clientLeft;
  const originY = frameRect.top + c.frame.clientTop;
  const frameTop = c.frame.offsetTop + c.frame.clientTop;
  c.container.style.setProperty('--pm-frame-right', `${c.frame.offsetLeft + c.frame.offsetWidth}px`);

  const labels = c.labels as HTMLElement[];
  const regions = c.targets.map((target): Region => {
    const at = target.dataset.at?.split(',').map(Number);
    const r = target.dataset.r?.split(',').map(Number);
    let region;
    if (at && r) {
      region = { cx: (at[0] / 100) * W, cy: (at[1] / 100) * H, rx: (r[0] / 100) * W, ry: (r[1] / 100) * H };
    } else {
      const b = target.getBoundingClientRect();
      const pad = Number(target.dataset.pad ?? 6);
      region = {
        cx: b.left - originX + b.width / 2,
        cy: b.top - originY + b.height / 2,
        rx: 0.55 * b.width + pad,
        ry: 0.57 * b.height + pad,
      };
    }
    // Keep loops from spilling far past the figure's sides.
    region.rx = Math.min(region.rx, (W + 6 - region.cx) / 1.13, (region.cx + 6) / 1.13);
    return region;
  });

  // Labels sit level with their loop, pushed down where they'd overlap.
  const placed = labels.map((label, i) => ({ i, label, y: regions[i].cy, top: 0 }));
  if (layout === 'side') {
    const byY = [...placed].sort((a, b) => a.y - b.y);
    byY.forEach((p, k) => {
      p.top = p.y - 12;
      if (k) {
        const prev = byY[k - 1];
        p.top = Math.max(p.top, prev.top + prev.label.offsetHeight + 4 + jitter(p.i).dy);
      }
      p.y = p.top + 12;
      p.label.style.top = `${frameTop + p.top}px`;
    });
  } else {
    placed.forEach((p) => (p.label.style.top = ''));
  }

  let html =
    `<filter id="${c.id}" x="-5%" y="-5%" width="110%" height="110%">` +
    '<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="3"/>' +
    '<feDisplacementMap in="SourceGraphic" scale="1.3"/></filter>';
  regions.forEach((r, i) => {
    const loop = loopPath(r.cx, r.cy, r.rx, r.ry, 1.7 * i + 0.4);
    const lead = leadPath(W + 22 - 5 + jitter(i).dx, placed[i].y, r.cx, r.cy, r.rx, r.ry, 2.9 * i + 1);
    html +=
      `<g filter="url(#${c.id})" style="--i:${i}">` +
      `<path d="${loop}" pathLength="1"/>` +
      `<path d="${lead}" pathLength="1" data-lead/></g>`;
    // Below the figure, a number left of each loop ties it to its label.
    if (layout === 'below') {
      const x = Math.max(r.cx - 1.13 * r.rx - 6, 4);
      html += `<text x="${fmt(x)}" y="${fmt(r.cy + 6)}" style="--i:${i}">${i + 1}</text>`;
    }
  });
  c.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  c.svg.innerHTML = html;
}

// Expects .pm-callouts holding the figure (frame) and its labels, with an
// svg.pm-ink inside the figure. Targets and labels are read on every draw.
export interface CalloutParts extends CalloutFrame {
  /** The elements marked with data-callout, read on every draw. */
  getTargets: () => HTMLElement[];
  /** One label element per target, in the same order. */
  getLabels: () => (HTMLElement | null | undefined)[];
}

export function attachCallouts({ container, frame, svg, getTargets, getLabels }: CalloutParts, o: Options): Cleanup {
  const id = `pm-pen-${++calloutCount}`;
  if (!o.animate) container.classList.add('pm-still');
  const draw = () => drawCallouts({ container, frame, svg, id, targets: getTargets(), labels: getLabels() }, o);
  draw();

  // Draws once a fifth of the way into the window, then redraws in place,
  // without animating, whenever the figure changes size.
  const stop = whenVisible(container, () => (container.dataset.on = ''), { rootMargin: '-20% 0px' });
  const ro = new ResizeObserver(draw);
  ro.observe(frame);
  window.addEventListener('resize', draw);
  const stopFonts = onFontsLoaded(draw);

  return () => {
    stop();
    ro.disconnect();
    stopFonts();
    window.removeEventListener('resize', draw);
    svg.innerHTML = '';
  };
}
