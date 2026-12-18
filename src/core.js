// margin-notes core: the drawing and layout shared by the plain-JS version
// (index.js) and the React components (react.js). Drawing of highlights,
// marks and brackets is done by Rough Notation (MIT, https://roughnotation.com).

import { annotate } from 'rough-notation';

// Timings, padding and colours follow benji.org's notes.
export const DEFAULTS = {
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

const STYLE_ID = 'margin-notes-style';

const CSS = `
:where([data-note]) { position: relative; }
:where(mark[data-mark]) { background: none; color: inherit; }
:where(.mn-mark) { position: relative; }
:where(.mn-note) {
  font-family: var(--mn-font, "Biro Script Plus", "BiroScriptPlus", "Caveat", cursive);
  font-feature-settings: "ss03" on;
  font-size: var(--mn-font-size, 1.375rem);
  line-height: 0.95;
  letter-spacing: -0.0025rem;
  color: var(--mn-color, #4a4a4a);
  text-wrap: balance;
  user-select: none;
  opacity: 0;
  transition: opacity 400ms ease-out;
}
:where(.mn-note.mn-shown) { opacity: 1; }
:where([data-note-layout="side"] > .mn-note) {
  position: absolute;
  top: 50%;
  left: calc(100% + var(--mn-gap));
  width: var(--mn-note-w);
  transform: translateY(-50%);
  text-align: left;
}
:where([data-note-layout="below"] > .mn-note) {
  position: relative;
  padding-top: 1.5rem;
  margin: 0 auto;
  max-width: var(--mn-note-w);
  text-align: center;
}

:where([data-callouts], .mn-callouts) { position: relative; }
:where(.mn-ink) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
:where(.mn-ink path) {
  fill: none;
  stroke: var(--mn-ink, #e8345c);
  stroke-width: 1.15;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
}
:where(.mn-ink path[data-lead]) { stroke-width: 0.85; stroke-opacity: 0.6; }
:where([data-on] .mn-ink path) {
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 0.6s cubic-bezier(0.4, 0, 0.2, 1) calc(var(--i) * 0.45s + 0.55s);
}
:where([data-on] .mn-ink path[data-lead]) {
  transition-duration: 0.3s;
  transition-delay: calc(var(--i) * 0.45s + 0.25s);
}
:where(.mn-callout-label) {
  position: absolute;
  left: calc(var(--mn-frame-right, 100%) + 22px + var(--dx, 0px));
  white-space: nowrap;
  transform: rotate(var(--tilt, 0deg));
  transform-origin: 0 12px;
  font-family: var(--mn-font, "Biro Script Plus", "BiroScriptPlus", "Caveat", cursive);
  font-feature-settings: "ss03" on;
  font-size: 1.3rem;
  line-height: 1.1;
  color: var(--mn-ink, #e8345c);
  opacity: 0;
}
:where([data-on] > .mn-callout-label) {
  opacity: 1;
  transition: opacity 0.35s ease calc(var(--i) * 0.45s + 0.15s);
}
:where([data-callout-layout="below"] .mn-ink path[data-lead]) { display: none; }
:where([data-callout-layout="below"] > .mn-callout-label) {
  position: static;
  display: inline-block;
  margin: 0.5rem 1rem 0 0;
  font-size: 1.15rem;
  transform: none;
}
:where(.mn-still, .mn-still *) { transition: none !important; }
`;

export function injectStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.prepend(style);
}


export function resolveOptions(options = {}) {
  const o = { ...DEFAULTS, ...options };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) o.animate = false;
  return o;
}

// Calls back once, the first time the element is on screen.
export function whenVisible(el, callback, observerOptions) {
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    callback();
  }, observerOptions);
  io.observe(el);
  return () => io.disconnect();
}

// ---- Marks: highlight, underline, circle, box, strike-through, crossed-off.

export function markPadding(o) {
  return window.innerWidth > o.wide ? [4, 6] : [6, 4];
}

export function markConfig(spec, text, o) {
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
// .mn-mark span, so the drawing moves with the text when the page reflows.
export function attachMark(el, spec, o) {
  const mark = annotate(el, markConfig(spec, el.textContent, o));
  const stop = whenVisible(el, () => mark.show(), { threshold: o.threshold });

  // Rough Notation only watches the window and the mark itself, and inline
  // marks don't report size changes, so watch the paragraph around it too.
  const block = el.parentElement?.parentElement;
  const ro = new ResizeObserver(() => {
    if (mark.isShowing()) mark.show();
  });
  if (block) ro.observe(block);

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
    window.removeEventListener('resize', onResize);
    mark.remove();
  };
}

// ---- Notes: a bracket beside or under a block, with a handwritten note.

// Puts the note beside the text when it fits in the window, under it otherwise.
export function chooseNoteLayout(wrapper, o) {
  const rect = wrapper.getBoundingClientRect();
  const viewport = document.documentElement.clientWidth;
  const room = viewport - o.edge - (rect.right + o.gap);
  const side = room >= o.minNoteWidth;
  const width = side ? Math.min(o.noteWidth, room) : Math.min(o.noteWidth * 1.25, rect.width);
  wrapper.style.setProperty('--mn-gap', `${o.gap}px`);
  wrapper.style.setProperty('--mn-note-w', `${Math.floor(width)}px`);
  const layout = side ? 'side' : 'below';
  wrapper.dataset.noteLayout = layout;
  return layout;
}

export function createBracket(body, layout, o) {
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

// Expects a [data-note] wrapper holding .mn-body (the text) and .mn-note.
export function attachNote({ wrapper, body, note }, o) {
  let layout = chooseNoteLayout(wrapper, o);
  let bracket = null;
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
      note.classList.add('mn-shown');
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

const fmt = (n) => n.toFixed(1);

// Two sine waves, so every loop and line wobbles a little differently.
export function wobble(seed) {
  return (t) => 0.9 * Math.sin(9 * t + seed) + 0.5 * Math.sin(23 * t + 2.3 * seed);
}

// Joins points with quadratic curves through their midpoints.
export function smoothPath(points) {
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
export function jitter(i) {
  const rand = (k) => {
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
export function loopPath(cx, cy, rx, ry, seed) {
  const noise = wobble(seed);
  const points = [];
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
export function leadPath(x0, y0, cx, cy, rx, ry, seed) {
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
  const points = [];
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
export function labelStyle(i) {
  const j = jitter(i);
  return { '--i': i, '--dx': `${j.dx}px`, '--tilt': `${j.tilt}deg` };
}

let calloutCount = 0;

// Puts labels beside the figure when the widest fits in the window.
export function chooseCalloutLayout(c, o) {
  c.container.dataset.calloutLayout = 'side';
  const widest = Math.max(0, ...c.labels.map((l) => l.offsetWidth + 22 + 14));
  const room = document.documentElement.clientWidth - o.edge - c.frame.getBoundingClientRect().right;
  const layout = room >= widest ? 'side' : 'below';
  c.container.dataset.calloutLayout = layout;
  return layout;
}

export function drawCallouts(c, o) {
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
  c.container.style.setProperty('--mn-frame-right', `${c.frame.offsetLeft + c.frame.offsetWidth}px`);

  const regions = c.targets.map((target) => {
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
  const placed = c.labels.map((label, i) => ({ i, label, y: regions[i].cy, top: 0 }));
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
  });
  c.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  c.svg.innerHTML = html;
}

// Expects .mn-callouts holding the figure (frame) and its labels, with an
// svg.mn-ink inside the figure. Targets and labels are read on every draw.
export function attachCallouts({ container, frame, svg, getTargets, getLabels }, o) {
  const id = `mn-pen-${++calloutCount}`;
  if (!o.animate) container.classList.add('mn-still');
  const draw = () => drawCallouts({ container, frame, svg, id, targets: getTargets(), labels: getLabels() }, o);
  draw();

  // Draws once a fifth of the way into the window, then redraws in place,
  // without animating, whenever the figure changes size.
  const stop = whenVisible(container, () => (container.dataset.on = ''), { rootMargin: '-20% 0px' });
  const ro = new ResizeObserver(draw);
  ro.observe(frame);
  window.addEventListener('resize', draw);

  return () => {
    stop();
    ro.disconnect();
    window.removeEventListener('resize', draw);
    svg.innerHTML = '';
  };
}
