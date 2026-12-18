'use client';

// margin-notes for React.
//
//   import { Note, Mark, Callouts, Callout } from 'margin-notes/react';
//
//   <Note note="the whole skill, really">
//     <p><Mark>The sentence to highlight.</Mark></p>
//   </Note>
//
//   <Mark type="underline">a word</Mark>   // also circle, box, strike-through, crossed-off
//
//   <Callouts as="figure">
//     <Callout label="three buttons, all primary">…</Callout>
//     <Callout label="a chart" at={[50, 62]} r={[22, 10]} />
//   </Callouts>
//
// The components render their own structure, so React keeps owning the DOM;
// only the drawings (SVG) are added by the shared core.

import { createElement as h, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { attachCallouts, attachMark, attachNote, injectStyles, labelStyle, resolveOptions } from './core.js';

// Layout runs before paint in the browser; on the server there is nothing to measure.
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function Mark({ type, color, strokeWidth, padding, iterations, duration, options, as = 'span', children, ...rest }) {
  const ref = useRef(null);
  const paddingKey = JSON.stringify(padding ?? null);
  const optionsKey = JSON.stringify(options ?? null);
  useEffect(() => {
    injectStyles();
    const spec = { type, color, strokeWidth, padding, iterations, duration };
    return attachMark(ref.current, spec, resolveOptions(options));
  }, [type, color, strokeWidth, paddingKey, iterations, duration, optionsKey]);
  return h('span', { className: 'mn-mark' }, h(as, { ...rest, ref }, children));
}

export function Note({ note, options, as = 'div', children, ...rest }) {
  const wrapper = useRef(null);
  const body = useRef(null);
  const noteEl = useRef(null);
  const optionsKey = JSON.stringify(options ?? null);
  useBrowserLayoutEffect(() => {
    injectStyles();
    return attachNote({ wrapper: wrapper.current, body: body.current, note: noteEl.current }, resolveOptions(options));
  }, [optionsKey]);
  return h(
    as,
    { ...rest, ref: wrapper, 'data-note': '' },
    h('div', { className: 'mn-body', ref: body }, children),
    h('div', { className: 'mn-note', ref: noteEl }, note),
  );
}

export function Callout({ label, at, r, pad, as = 'span', children, ...rest }) {
  return h(
    as,
    { ...rest, 'data-callout': label, 'data-at': at?.join(','), 'data-r': r?.join(','), 'data-pad': pad },
    children,
  );
}

const SEP = '\u0000';

export function Callouts({ options, as = 'div', children, ...rest }) {
  const container = useRef(null);
  const frame = useRef(null);
  const svg = useRef(null);
  const labelEls = useRef([]);
  const [labels, setLabels] = useState([]);

  // Reads the labels of the <Callout>s inside after every render, so they
  // can be rendered beside the figure.
  useBrowserLayoutEffect(() => {
    const next = [...frame.current.querySelectorAll('[data-callout]')].map((el) => el.dataset.callout);
    setLabels((prev) => (prev.join(SEP) === next.join(SEP) ? prev : next));
  });

  const labelsKey = labels.join(SEP);
  const optionsKey = JSON.stringify(options ?? null);
  useBrowserLayoutEffect(() => {
    injectStyles();
    return attachCallouts(
      {
        container: container.current,
        frame: frame.current,
        svg: svg.current,
        getTargets: () => [...frame.current.querySelectorAll('[data-callout]')],
        getLabels: () => labelEls.current.slice(0, labels.length),
      },
      resolveOptions(options),
    );
  }, [labelsKey, optionsKey]);

  return h(
    'div',
    { className: 'mn-callouts', ref: container },
    h(as, { ...rest, ref: frame, 'data-callouts': '' }, children, h('svg', { ref: svg, className: 'mn-ink', 'aria-hidden': true })),
    labels.map((label, i) =>
      h(
        'span',
        {
          key: i,
          className: 'mn-callout-label',
          style: labelStyle(i),
          ref: (el) => {
            labelEls.current[i] = el;
          },
        },
        label,
      ),
    ),
  );
}
