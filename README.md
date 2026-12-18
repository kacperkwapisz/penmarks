# penmarks

Hand-drawn highlights, brackets, side notes and figure callouts for articles, in plain JavaScript or React. Highlights, marks and brackets are drawn with [Rough Notation](https://roughnotation.com); callout loops and leader lines are drawn by this package.

See it, and the docs, at [kacperkwapisz.github.io/penmarks](https://kacperkwapisz.github.io/penmarks/).

```sh
pnpm add penmarks
```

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
  import { init } from 'penmarks';
  await document.fonts.ready;
  const notes = init(); // notes.destroy() removes the drawings
</script>
```

## React

```jsx
import { Note, Mark, Callouts, Callout } from 'penmarks/react';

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
- `init(root, options)` and every component's `options` prop take the settings in `DEFAULTS` (`src/core.ts`).
- CSS variables: `--pm-font`, `--pm-font-size`, `--pm-color` (side notes), `--pm-ink` (callouts).

## Font

Notes and callout labels use `--pm-font`, falling back to "Biro Script Plus", then Caveat, then any cursive font. Load the font yourself with `@font-face`; the home page's copy lives in `public/fonts/` and is not part of the package (`files` in `package.json` only ships `dist/`).

The package is written in TypeScript and ships its types.

## Development

```sh
pnpm install
pnpm dev          # home page at http://localhost:4817, plain-JS test page at /vanilla.html
pnpm typecheck
pnpm test         # Vitest with jsdom, in tests/
pnpm build        # the package: dist/*.js and dist/*.d.ts
pnpm build:site   # the home page: site-dist/
```

The home page lives in `site/` and imports the library as `penmarks` and `penmarks/react`, the way an app would. `@/` points at `site/`.

`pnpm install` turns on the pre-push hook in `.githooks/`, which runs every check above before a push. CI doesn't run on pushes: the Check workflow is started by hand, once per pull request before merging, and the Pages workflow checks and publishes the home page when `main` changes.
