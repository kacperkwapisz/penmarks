import { useEffect, useMemo, useState } from 'react';
import { highlight, type LanguageName } from 'sugar-high';

// A code sample with optional React / Plain JS tabs and a copy button.
// The chosen tab is shared by every sample on the page and remembered.

type Lang = 'react' | 'js';
const LANG_KEY = 'penmarks-lang';
const listeners = new Set<(lang: Lang) => void>();
let lang: Lang = localStorage.getItem(LANG_KEY) === 'js' ? 'js' : 'react';

function useLang(): [Lang, (next: Lang) => void] {
  const [value, setValue] = useState(lang);
  useEffect(() => {
    listeners.add(setValue);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  const choose = (next: Lang) => {
    lang = next;
    localStorage.setItem(LANG_KEY, next);
    listeners.forEach((fn) => fn(next));
  };
  return [value, choose];
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="copy"
      data-copied={copied || undefined}
      onClick={() => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      <span className="copy-label" aria-live="polite">
        {copied ? 'Copied' : ''}
      </span>
      <svg viewBox="0 0 16 16" aria-hidden="true" className="icon copy-icon">
        <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
        <path d="M10.5 5.5v-2a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 3.5V9A1.5 1.5 0 0 0 4 10.5h1.5" />
      </svg>
      <svg viewBox="0 0 16 16" aria-hidden="true" className="icon check-icon">
        <path d="M3 8.5l3 3 7-7" />
      </svg>
      <span className="visually-hidden">Copy</span>
    </button>
  );
}

type CodeProps =
  | { code: string; lang?: LanguageName; label?: string; prompt?: boolean; js?: never; react?: never }
  | { js: string; react: string; code?: never; lang?: never; label?: never; prompt?: never };

export function Code(props: CodeProps) {
  const [current, choose] = useLang();
  const text = props.code ?? (current === 'js' ? props.js : props.react);
  // React samples are JSX. A plain JS sample that starts with a tag is markup.
  const language = props.lang ?? (current === 'js' && text.trimStart().startsWith('<') ? 'html' : 'javascript');
  const html = useMemo(() => highlight(text, { lang: language }), [text, language]);

  if (props.prompt) {
    return (
      <div className="install">
        <code>
          <span className="prompt" aria-hidden="true">
            $
          </span>
          {text}
        </code>
        <CopyButton text={text} />
      </div>
    );
  }

  return (
    <figure className="code">
      <div className="code-bar">
        {props.code === undefined ? (
          <div className="tabs" role="group" aria-label="Language">
            {(
              [
                ['react', 'React'],
                ['js', 'Plain JS'],
              ] as const
            ).map(([id, name]) => (
              <button key={id} type="button" aria-pressed={current === id} onClick={() => choose(id)}>
                {name}
              </button>
            ))}
          </div>
        ) : (
          <span className="code-label">{props.label}</span>
        )}
        <CopyButton text={text} />
      </div>
      <pre>
        <code dangerouslySetInnerHTML={{ __html: html }} />
      </pre>
    </figure>
  );
}
