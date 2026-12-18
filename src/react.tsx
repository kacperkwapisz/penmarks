'use client';

// penmarks for React.
//
//   import { Note, Mark, Callouts, Callout } from 'penmarks/react';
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

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import {
  attachCallouts,
  attachMark,
  attachNote,
  injectStyles,
  labelStyle,
  resolveOptions,
  type MarkSpec,
  type Options,
} from './core';

export type { MarkSpec, MarkType, Options } from './core';

// Layout runs before paint in the browser; on the server there is nothing to measure.
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

type Polymorphic<Props> = Props &
  Omit<HTMLAttributes<HTMLElement>, keyof Props | 'children'> & {
    /** Element to render. */
    as?: ElementType;
    children?: ReactNode;
  };

export type MarkProps = Polymorphic<
  MarkSpec & {
    /** Settings from DEFAULTS to change for this mark. */
    options?: Partial<Options>;
  }
>;

export function Mark({ type, color, strokeWidth, padding, iterations, duration, options, as: Tag = 'span', children, ...rest }: MarkProps) {
  const ref = useRef<HTMLElement>(null);
  const paddingKey = JSON.stringify(padding ?? null);
  const optionsKey = JSON.stringify(options ?? null);
  useEffect(() => {
    injectStyles();
    const spec = { type, color, strokeWidth, padding, iterations, duration };
    return attachMark(ref.current!, spec, resolveOptions(options));
  }, [type, color, strokeWidth, paddingKey, iterations, duration, optionsKey]);
  return (
    <span className="pm-mark">
      <Tag {...rest} ref={ref}>
        {children}
      </Tag>
    </span>
  );
}

export type NoteProps = Polymorphic<{
  /** The handwritten line. Any inline content. */
  note: ReactNode;
  options?: Partial<Options>;
}>;

export function Note({ note, options, as: Tag = 'div', children, ...rest }: NoteProps) {
  const wrapper = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const noteEl = useRef<HTMLDivElement>(null);
  const optionsKey = JSON.stringify(options ?? null);
  useBrowserLayoutEffect(() => {
    injectStyles();
    return attachNote({ wrapper: wrapper.current!, body: body.current!, note: noteEl.current! }, resolveOptions(options));
  }, [optionsKey]);
  return (
    <Tag {...rest} ref={wrapper} data-note="">
      <div className="pm-body" ref={body}>
        {children}
      </div>
      <div className="pm-note" ref={noteEl}>
        {note}
      </div>
    </Tag>
  );
}

export type CalloutProps = Polymorphic<{
  /** The handwritten label beside the figure. */
  label: string;
  /** Centre of the loop in percent of the figure, instead of this element. */
  at?: [number, number];
  /** Horizontal and vertical radius of the loop in percent of the figure. */
  r?: [number, number];
  /** Space between the element and its loop in px. Defaults to 6. */
  pad?: number;
}>;

export function Callout({ label, at, r, pad, as: Tag = 'span', children, ...rest }: CalloutProps) {
  return (
    <Tag {...rest} data-callout={label} data-at={at?.join(',')} data-r={r?.join(',')} data-pad={pad}>
      {children}
    </Tag>
  );
}

const SEP = '\u0000';

export type CalloutsProps = Polymorphic<{ options?: Partial<Options> }>;

export function Callouts({ options, as: Tag = 'div', children, ...rest }: CalloutsProps) {
  const container = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const labelEls = useRef<(HTMLSpanElement | null)[]>([]);
  const [labels, setLabels] = useState<string[]>([]);

  // Reads the labels of the <Callout>s inside after every render, so they
  // can be rendered beside the figure.
  useBrowserLayoutEffect(() => {
    const next = [...frame.current!.querySelectorAll<HTMLElement>('[data-callout]')].map((el) => el.dataset.callout ?? '');
    setLabels((prev) => (prev.join(SEP) === next.join(SEP) ? prev : next));
  });

  const labelsKey = labels.join(SEP);
  const optionsKey = JSON.stringify(options ?? null);
  useBrowserLayoutEffect(() => {
    injectStyles();
    return attachCallouts(
      {
        container: container.current!,
        frame: frame.current!,
        svg: svg.current!,
        getTargets: () => [...frame.current!.querySelectorAll<HTMLElement>('[data-callout]')],
        getLabels: () => labelEls.current.slice(0, labels.length),
      },
      resolveOptions(options),
    );
  }, [labelsKey, optionsKey]);

  return (
    <div className="pm-callouts" ref={container}>
      <Tag {...rest} ref={frame} data-callouts="">
        {children}
        <svg ref={svg} className="pm-ink" aria-hidden="true" />
      </Tag>
      {labels.map((label, i) => (
        <span
          key={i}
          className="pm-callout-label"
          style={labelStyle(i) as CSSProperties}
          ref={(el) => {
            labelEls.current[i] = el;
          }}
        >
          {label}
        </span>
      ))}
    </div>
  );
}
