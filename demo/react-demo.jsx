import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Callout, Callouts, Mark, Note } from '../src/react.js';

function Demo() {
  return (
    <article>
      <nav>
        <a href="/">Plain JS</a>
        <a href="/react.html" aria-current="page">React</a>
      </nav>
      <h1>margin-notes in React</h1>
      <p>
        The same page, built with the React components. Scroll down to watch them, and resize the window to see the
        notes move from the margin to under the text.
      </p>
      <p style={{ minHeight: '70vh', color: '#999' }}>↓</p>

      <h1>What the skill teaches</h1>
      <p>The skill is built around one sentence:</p>

      <Note note="the whole skill, really">
        <p>
          <Mark as="mark">
            It reads as a real product, simplified to what the viewer needs, framed with intent, and every motion has a
            cause.
          </Mark>
        </p>
      </Note>

      <p>
        Faux UI from agents tends to go wrong in the same few ways. The most common are <Mark type="underline">too much</Mark>{' '}
        (real words in every cell, packed tight), <Mark type="circle">too little</Mark> (a wireframe that doesn't read as
        a product) and <Mark type="box">boxed</Mark> (the whole window shrunk into a card, like a pasted screenshot).
      </p>

      <p>
        Then there's <Mark type="strike-through">flat</Mark>, where everything has the same weight, and{' '}
        <Mark color="#c3fae8">bland</Mark>, where the brief's style never shows up.
      </p>

      <h1>A note without a highlight</h1>

      <Note note="fair warning">
        <p>
          It still may not nail it in one shot. The first pass is usually a big step up from what an agent makes on its
          own, but most demos still take me a few rounds of feedback.
        </p>
      </Note>

      <h1>Callouts on a figure</h1>
      <p>
        Wrap a figure in <code>&lt;Callouts&gt;</code> and mark its parts with <code>&lt;Callout&gt;</code>.
      </p>

      <Callouts as="figure" className="mock">
        <div className="mock-head">
          <Callout label="a header nobody reads">Billing · Overview · v2</Callout>
          <span>Draft</span>
        </div>
        <div className="mock-title">Your plan</div>
        <div className="mock-sub">Pro, billed monthly</div>
        <Callout as="div" className="mock-buttons" label="three buttons, all primary">
          <span>Upgrade</span>
          <span>Change plan</span>
          <span>Cancel</span>
        </Callout>
        <div className="mock-chart" />
        <Callout label="a chart with no numbers" at={[50, 62]} r={[22, 10]} />
        <div className="mock-foot">
          <Callout label="legal text in the footer">Prices exclude VAT. Terms apply.</Callout>
          <span>© 2026</span>
        </div>
      </Callouts>

      <h1>A note with rich content</h1>

      <Note
        note={
          <>
            try it on <em>your</em> phone
          </>
        }
      >
        <p>
          Resize the window. When there's no room in the margin, the bracket moves under the paragraph and the note
          follows it.
        </p>
      </Note>
    </article>
  );
}

// Render after the web fonts load, so the first layout is measured with them.
document.fonts.ready.then(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <Demo />
    </StrictMode>,
  );
});
