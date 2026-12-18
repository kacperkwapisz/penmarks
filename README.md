# margin-notes

Hand-drawn highlights, brackets, side notes and figure callouts for articles, in plain JavaScript or React. Highlights, marks and brackets are drawn with [Rough Notation](https://roughnotation.com); callout loops and leader lines are drawn by this package.

## Plain JavaScript

```html
<div data-note="the whole skill, really">
  <p><mark data-mark>The sentence to highlight.</mark></p>
</div>

<p>Too <span data-mark="underline">much</span>, too <span data-mark="circle">little</span>.</p>

<figure data-callouts>
  …
  <span data-callout="three buttons, all primary">…</span>
  <span data-callout="a chart with no numbers" data-at="50,62" data-r="22,10"></span>
</figure>

<script type="module">
  import { init } from 'margin-notes';
  await document.fonts.ready;
  const notes = init(); // notes.destroy() removes the drawings
</script>
```

## React

```jsx
import { Note, Mark, Callouts, Callout } from 'margin-notes/react';

<Note note="the whole skill, really">
  <p><Mark>The sentence to highlight.</Mark></p>
</Note>

<Mark type="underline">much</Mark>

<Callouts as="figure">
  <Callout label="three buttons, all primary">…</Callout>
  <Callout label="a chart with no numbers" at={[50, 62]} r={[22, 10]} />
</Callouts>
```

The components are client components (`'use client'`).

## Options

- Mark types: `highlight` (default), `underline`, `circle`, `box`, `strike-through`, `crossed-off`.
- Per mark: `color`, `duration`, `padding`, `strokeWidth`, `iterations` (`data-*` attributes in plain JS, props in React).
- Per callout: `at` and `r` place a loop by percentage of the figure instead of around an element; `pad` sets its distance from the element (default 6px).
- `init(root, options)` and every component's `options` prop take the settings in `DEFAULTS` (`src/core.js`).
- CSS variables: `--mn-font`, `--mn-font-size`, `--mn-color` (side notes), `--mn-ink` (callouts).

## Font

Notes and callout labels use `--mn-font`, falling back to "Biro Script Plus", then Caveat, then any cursive font. Load the font yourself with `@font-face`; the demo's copy lives in `public/fonts/` and is not part of the package (`files` in `package.json` only ships `src/`).

## Demo

```sh
pnpm install
pnpm dev   # http://localhost:4817 (plain JS) and /react.html (React)
```
