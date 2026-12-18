// margin-notes for plain JavaScript: reads data attributes and draws.
//
//   <div data-note="the whole skill, really">
//     <p><mark data-mark>The sentence to highlight.</mark></p>
//   </div>
//
//   <span data-mark="underline">a word</span>   (also: circle, box, highlight,
//                                                strike-through, crossed-off)
//   Options per mark: data-color, data-duration, data-padding,
//   data-stroke-width, data-iterations.
//
//   <figure data-callouts>
//     …
//     <span data-callout="three buttons, all primary">…</span>
//     <span data-callout="a chart" data-at="50,62" data-r="22,10"></span>
//   </figure>
//
//   import { init } from 'margin-notes';
//   await document.fonts.ready; // measure after web fonts change the layout
//   const notes = init();       // init(root, options); notes.destroy() undoes it
//
// The handwriting font is the CSS variable --mn-font, then "Biro Script Plus",
// then Caveat. Other variables: --mn-font-size, --mn-color, --mn-ink.

import {
  attachCallouts,
  attachMark,
  attachNote,
  injectStyles,
  labelStyle,
  resolveOptions,
} from './core.js';

export { DEFAULTS } from './core.js';

const num = (value) => (value == null || value === '' ? undefined : Number(value));

function markSpec(el) {
  const d = el.dataset;
  return {
    type: d.mark || 'highlight',
    color: d.color,
    strokeWidth: num(d.strokeWidth),
    padding: num(d.padding),
    iterations: num(d.iterations),
    duration: num(d.duration),
  };
}

// Puts the mark in a position: relative span so its drawing moves with the text.
function anchorMark(el) {
  if (el.parentElement.classList.contains('mn-mark')) return;
  const anchor = document.createElement('span');
  anchor.className = 'mn-mark';
  el.replaceWith(anchor);
  anchor.append(el);
}

// Wraps the note's content in .mn-body and adds the handwritten .mn-note.
function prepareNote(wrapper) {
  let body = wrapper.querySelector(':scope > .mn-body');
  let note = wrapper.querySelector(':scope > .mn-note');
  if (body && note) return { wrapper, body, note };

  const custom = wrapper.querySelector(':scope > [data-note-text]');
  note = document.createElement('div');
  note.className = 'mn-note';
  if (custom) {
    note.append(...custom.childNodes);
    custom.remove();
  } else {
    note.textContent = wrapper.dataset.note;
  }

  body = document.createElement('div');
  body.className = 'mn-body';
  body.append(...wrapper.childNodes);
  wrapper.append(body, note);
  return { wrapper, body, note };
}

// Wraps the figure in .mn-callouts, adds the drawing layer and one label per callout.
function prepareCallouts(frame) {
  let container = frame.parentElement;
  if (!container.classList.contains('mn-callouts')) {
    container = document.createElement('div');
    container.className = 'mn-callouts';
    frame.replaceWith(container);
    container.append(frame);
  }
  container.querySelectorAll(':scope > .mn-callout-label').forEach((l) => l.remove());
  frame.querySelector(':scope > .mn-ink')?.remove();

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'mn-ink');
  svg.setAttribute('aria-hidden', 'true');
  frame.append(svg);

  const targets = [...frame.querySelectorAll('[data-callout]')];
  const labels = targets.map((target, i) => {
    const label = document.createElement('span');
    label.className = 'mn-callout-label';
    label.textContent = target.dataset.callout;
    for (const [key, value] of Object.entries(labelStyle(i))) label.style.setProperty(key, value);
    container.append(label);
    return label;
  });

  return { container, frame, svg, getTargets: () => targets, getLabels: () => labels };
}

export function init(root = document, options = {}) {
  const o = resolveOptions(options);
  injectStyles();
  const cleanups = [];

  for (const el of root.querySelectorAll('[data-mark]')) {
    anchorMark(el);
    cleanups.push(attachMark(el, markSpec(el), o));
  }
  for (const wrapper of root.querySelectorAll('[data-note]')) {
    cleanups.push(attachNote(prepareNote(wrapper), o));
  }
  for (const frame of root.querySelectorAll('[data-callouts]')) {
    cleanups.push(attachCallouts(prepareCallouts(frame), o));
  }

  return {
    // Removes the drawings and stops watching the page.
    destroy() {
      cleanups.forEach((cleanup) => cleanup());
    },
  };
}
