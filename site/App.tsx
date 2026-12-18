import { useState, type ReactNode } from 'react';
import { Callout, Callouts, Mark, Note, type Options } from 'penmarks/react';
import readme from '../README.md?raw';
import { version } from '../package.json';
import { Code } from '@/Code';
import { Props } from '@/Props';
import * as snippets from '@/snippets';

// The opening marks draw once per visit; later page views show them drawn.
const SEEN_KEY = 'penmarks-seen-intro';
const seenIntro = sessionStorage.getItem(SEEN_KEY) === '1';
sessionStorage.setItem(SEEN_KEY, '1');
const intro: Partial<Options> | undefined = seenIntro ? { animate: false } : undefined;

const REPO = 'https://github.com/kacperkwapisz/penmarks';
const NPM = 'https://www.npmjs.com/package/penmarks';

// One red pen for the single marks, like an editor's, instead of the default mix.
const PEN = '#e8345c';
// Full-strength marker yellow glares on a dark page.
const MARKER = matchMedia('(prefers-color-scheme: dark)').matches ? '#d9b42f' : undefined;

function ReplayIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="icon">
      <path d="M2.5 8a5.5 5.5 0 1 0 1.7-4" />
      <path d="M2.5 2.5v3h3" />
    </svg>
  );
}

// Draws its contents again: remounting the components runs their animations anew.
function Demo({ children }: { children: ReactNode }) {
  const [round, setRound] = useState(0);
  return (
    <div className="demo">
      <div key={round}>{children}</div>
      <button type="button" className="pill" onClick={() => setRound((n) => n + 1)}>
        <ReplayIcon />
        Replay
      </button>
    </div>
  );
}

function CopyMarkdown() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="quiet-button"
      aria-live="polite"
      onClick={() => {
        navigator.clipboard.writeText(readme);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? (
        'Copied'
      ) : (
        <>
          Copy <span className="wide-only">docs as </span>Markdown
        </>
      )}
    </button>
  );
}

export function App() {
  const [marksOn, setMarksOn] = useState(true);
  const [round, setRound] = useState(0);

  return (
    <main className="page" data-marks={marksOn ? 'on' : 'off'}>
      <header className="masthead">
        <span className="wordmark">penmarks</span>
        <div className="masthead-tools">
          <a className="quiet-button" href={REPO}>
            GitHub
          </a>
          <CopyMarkdown />
          <label className="switch">
            <input
              type="checkbox"
              role="switch"
              checked={marksOn}
              onChange={(e) => {
                setMarksOn(e.target.checked);
                if (e.target.checked) setRound((n) => n + 1);
              }}
            />
            Marks
          </label>
        </div>
      </header>

      <div key={round}>
        <Note note="none of this is an image" options={intro}>
          <p className="lede">
            <strong>Hand-drawn highlights, margin notes and pen callouts for the web.</strong>{' '}
            <Mark as="mark" color={MARKER} options={intro}>
              Every mark on this page is drawn by penmarks
            </Mark>{' '}
            as it scrolls into view, in plain JavaScript or React.
          </p>
        </Note>

        <Code prompt code="pnpm add penmarks" />

        <section>
          <div className="section-head">
            <h2>Marks</h2>
            <span>highlight, underline, circle, box, strike</span>
          </div>
          <p>
            A marker spans as many lines as the text does, and every mark redraws when its paragraph reflows.
          </p>
          <Demo>
            <p>
              Mark a phrase with a{' '}
              <Mark as="mark" color={MARKER}>
                marker
              </Mark>, <Mark type="underline" color={PEN}>
                underline it
              </Mark>
              , <Mark type="circle" color={PEN}>
                circle a word
              </Mark>
              , put a <Mark type="box" color={PEN}>
                box
              </Mark>{' '}
              around it or <Mark type="strike-through" color={PEN}>
                strike it out
              </Mark>
              .
            </p>
          </Demo>
          <Code js={snippets.marksJs} react={snippets.marksReact} />
        </section>

        <section>
          <div className="section-head">
            <h2>Margin notes</h2>
            <span>moves under the text on narrow screens</span>
          </div>
          <Demo>
            <Note note="worth reading twice">
              <p>
                A note gets a thin bracket beside its paragraph and a line of handwriting in the margin. When the margin
                is too narrow, the bracket moves under the paragraph and the note follows it.
              </p>
            </Note>
          </Demo>
          <Code js={snippets.noteJs} react={snippets.noteReact} />
        </section>

        <section>
          <div className="section-head">
            <h2>Callouts</h2>
          </div>
          <p>
            Loop a pen around parts of a figure and label them beside it. Point at an element inside the figure, or at
            a region in percent when the figure is an image.
          </p>
          <Demo>
            <Callouts as="figure" className="stage">
              <div className="checkout">
                <div className="checkout-row">
                  <span>Studio plan, yearly</span>
                  <span>€96.00</span>
                </div>
                <div className="checkout-row">
                  <span>VAT 23%</span>
                  <span>€22.08</span>
                </div>
                <div className="checkout-row checkout-total">
                  <span>Total</span>
                  <Callout label="the total, finally">€118.08</Callout>
                </div>
                <Callout className="checkout-pay" label="one clear action" pad={3}>
                  Pay €118.08
                </Callout>
                <Callout className="checkout-fine" label="the way out, in plain words" pad={3}>
                  Cancel any time from Settings.
                </Callout>
              </div>
            </Callouts>
          </Demo>
          <Code js={snippets.calloutsJs} react={snippets.calloutsReact} />
        </section>

        <section>
          <div className="section-head">
            <h2>Setup</h2>
          </div>
          <p>
            In React, import the components. They render their own markup and add only the drawings, so React keeps
            owning the page. In plain JavaScript, add the data attributes and call <code>init()</code>.
          </p>
          <Code js={snippets.setupJs} react={snippets.setupReact} />
          <p>
            The handwriting is Biro Script Plus by Ingo Zimmermann, a commercial font you load yourself. Without it,
            penmarks falls back to Caveat, then any cursive font. Set <code>--pm-font</code> to use another face.
          </p>
          <Code label="CSS" lang="css" code={snippets.fontCss} />
        </section>

        <section>
          <div className="section-head">
            <h2>Reference</h2>
            <span>React props, or data attributes in plain JS</span>
          </div>
          <Props title="Mark" rows={snippets.markProps} />
          <Props title="Note" rows={snippets.noteProps} />
          <Props title="Callout" rows={snippets.calloutProps} />
          <Props title="CSS variables" rows={snippets.cssVars} />
        </section>
      </div>

      <footer className="colophon">
        <span>
          MIT, <a href={NPM}>v{version} on npm</a>
        </span>
        <span>
          Drawn with <a href="https://roughnotation.com">Rough Notation</a>, after the notes on{' '}
          <a href="https://benji.org/stageshow">benji.org</a>
        </span>
      </footer>
    </main>
  );
}
