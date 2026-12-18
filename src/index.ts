// penmarks for plain JavaScript: reads data attributes and draws.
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
//   import { init } from 'penmarks';
//   await document.fonts.ready; // measure after web fonts change the layout
//   const notes = init();       // init(root, options); notes.destroy() undoes it
//
// The handwriting font is the CSS variable --pm-font, then "Biro Script Plus",
// then Caveat. Other variables: --pm-font-size, --pm-color, --pm-ink.

import {
  attachCallouts,
  attachMark,
  attachNote,
  injectStyles,
  labelStyle,
  resolveOptions,
  type CalloutParts,
  type MarkSpec,
  type MarkType,
  type NoteParts,
  type Options,
} from './core';

export { DEFAULTS } from './core';
export type { MarkSpec, MarkType, Options } from './core';

const num = (value: string | undefined) => (value == null || value === '' ? undefined : Number(value));

function markSpec(el: HTMLElement): MarkSpec {
  const d = el.dataset;
  return {
    type: (d.mark || 'highlight') as MarkType,
    color: d.color,
    strokeWidth: num(d.strokeWidth),
    padding: num(d.padding),
    iterations: num(d.iterations),
    duration: num(d.duration),
  };
}

// Puts the mark in a position: relative span so its drawing moves with the text.
function anchorMark(el: HTMLElement): void {
  if (el.parentElement?.classList.contains('pm-mark')) return;
  const anchor = document.createElement('span');
  anchor.className = 'pm-mark';
  el.replaceWith(anchor);
  anchor.append(el);
}

// Wraps the note's content in .pm-body and adds the handwritten .pm-note.
function prepareNote(wrapper: HTMLElement): NoteParts {
  let body = wrapper.querySelector<HTMLElement>(':scope > .pm-body');
  let note = wrapper.querySelector<HTMLElement>(':scope > .pm-note');
  if (body && note) return { wrapper, body, note };

  const custom = wrapper.querySelector(':scope > [data-note-text]');
  note = document.createElement('div');
  note.className = 'pm-note';
  if (custom) {
    note.append(...custom.childNodes);
    custom.remove();
  } else {
    note.textContent = wrapper.dataset.note ?? '';
  }

  body = document.createElement('div');
  body.className = 'pm-body';
  body.append(...wrapper.childNodes);
  wrapper.append(body, note);
  return { wrapper, body, note };
}

// Wraps the figure in .pm-callouts, adds the drawing layer and one label per callout.
function prepareCallouts(frame: HTMLElement): CalloutParts {
  let container = frame.parentElement as HTMLElement;
  if (!container.classList.contains('pm-callouts')) {
    container = document.createElement('div');
    container.className = 'pm-callouts';
    frame.replaceWith(container);
    container.append(frame);
  }
  container.querySelectorAll(':scope > .pm-callout-label').forEach((l) => l.remove());
  frame.querySelector(':scope > .pm-ink')?.remove();

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'pm-ink');
  svg.setAttribute('aria-hidden', 'true');
  frame.append(svg);

  const targets = [...frame.querySelectorAll<HTMLElement>('[data-callout]')];
  const labels = targets.map((target, i) => {
    const label = document.createElement('span');
    label.className = 'pm-callout-label';
    label.textContent = target.dataset.callout ?? '';
    for (const [key, value] of Object.entries(labelStyle(i))) label.style.setProperty(key, String(value));
    container.append(label);
    return label;
  });

  return { container, frame, svg, getTargets: () => targets, getLabels: () => labels };
}

/** Draws every data-mark, data-note and data-callouts element under root. */
export function init(root: ParentNode = document, options: Partial<Options> = {}): { destroy: () => void } {
  const o = resolveOptions(options);
  injectStyles();
  const cleanups: (() => void)[] = [];

  for (const el of root.querySelectorAll<HTMLElement>('[data-mark]')) {
    anchorMark(el);
    cleanups.push(attachMark(el, markSpec(el), o));
  }
  for (const wrapper of root.querySelectorAll<HTMLElement>('[data-note]')) {
    cleanups.push(attachNote(prepareNote(wrapper), o));
  }
  for (const frame of root.querySelectorAll<HTMLElement>('[data-callouts]')) {
    cleanups.push(attachCallouts(prepareCallouts(frame), o));
  }

  return {
    // Removes the drawings and stops watching the page.
    destroy() {
      cleanups.forEach((cleanup) => cleanup());
    },
  };
}
