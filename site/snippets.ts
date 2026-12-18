// Code samples and reference rows shown on the home page.

export const marksJs = `<p>
  Mark a phrase with a <mark data-mark>marker</mark>,
  <span data-mark="underline" data-color="#e8345c">underline it</span>,
  <span data-mark="circle" data-color="#e8345c">circle a word</span>,
  put a <span data-mark="box" data-color="#e8345c">box</span> around it
  or <span data-mark="strike-through" data-color="#e8345c">strike it out</span>.
</p>`;

export const marksReact = `<p>
  Mark a phrase with a <Mark>marker</Mark>,{' '}
  <Mark type="underline" color="#e8345c">underline it</Mark>,{' '}
  <Mark type="circle" color="#e8345c">circle a word</Mark>,
  put a <Mark type="box" color="#e8345c">box</Mark> around it
  or <Mark type="strike-through" color="#e8345c">strike it out</Mark>.
</p>`;

export const noteJs = `<div data-note="worth reading twice">
  <p>A note gets a thin bracket beside its paragraph…</p>
</div>`;

export const noteReact = `<Note note="worth reading twice">
  <p>A note gets a thin bracket beside its paragraph…</p>
</Note>`;

export const calloutsJs = `<figure data-callouts>
  <img src="checkout.png" alt="Checkout" />
  <span data-callout="the total, finally" data-at="78,58" data-r="14,8"></span>
</figure>

<figure data-callouts>
  <button data-callout="one clear action">Pay €118.08</button>
</figure>`;

export const calloutsReact = `<Callouts as="figure">
  <img src="checkout.png" alt="Checkout" />
  <Callout label="the total, finally" at={[78, 58]} r={[14, 8]} />
</Callouts>

<Callouts as="figure">
  <Callout as="button" label="one clear action">Pay €118.08</Callout>
</Callouts>`;

export const setupJs = `import { init } from 'penmarks';

await document.fonts.ready; // measure once the fonts have loaded
const marks = init();       // later: marks.destroy()`;

export const setupReact = `import { Note, Mark, Callouts, Callout } from 'penmarks/react';`;

export const fontCss = `@font-face {
  font-family: "Biro Script Plus";
  src: url("/fonts/BiroScriptPlus.woff2") format("woff2");
  font-display: swap;
}`;

export interface PropRow {
  name: string;
  description: string;
  fallback?: string;
}

export const markProps: PropRow[] = [
  { name: 'type', description: 'highlight, underline, circle, box, strike-through or crossed-off', fallback: 'highlight' },
  { name: 'color', description: 'Ink colour. Other marks pick from six colours by text length', fallback: '#ffd43b' },
  { name: 'duration', description: 'Drawing time in ms', fallback: '700 highlight, 2000 others' },
  { name: 'padding', description: 'Space around the text in px' },
  { name: 'strokeWidth', description: 'Line width in px', fallback: '1.5' },
  { name: 'iterations', description: 'How many passes the pen makes', fallback: '2' },
];

export const noteProps: PropRow[] = [{ name: 'note', description: 'The handwritten line. In React, any inline content' }];

export const calloutProps: PropRow[] = [
  { name: 'label', description: 'The handwritten label beside the figure' },
  { name: 'at', description: 'Centre of the loop in percent of the figure' },
  { name: 'r', description: 'Radius of the loop in percent of the figure' },
  { name: 'pad', description: 'Space between the element and its loop in px', fallback: '6' },
];

export const cssVars: PropRow[] = [
  { name: '--pm-font', description: 'Handwriting face for notes and labels', fallback: 'Biro Script Plus' },
  { name: '--pm-font-size', description: 'Size of margin notes', fallback: '1.375rem' },
  { name: '--pm-color', description: 'Colour of margin notes', fallback: '#4a4a4a' },
  { name: '--pm-ink', description: 'Colour of callout loops, lines and labels', fallback: '#e8345c' },
];
