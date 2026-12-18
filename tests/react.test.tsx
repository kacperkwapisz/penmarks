// @vitest-environment jsdom
import { StrictMode, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { showAll } from './setup';
import { Callout, Callouts, Mark, Note } from '../src/react';

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const render = (ui: React.ReactNode) => act(() => root.render(<StrictMode>{ui}</StrictMode>));

describe('React components', () => {
  it('renders a note around its children', () => {
    render(
      <Note note="worth reading twice">
        <p>Text</p>
      </Note>,
    );
    const wrapper = host.querySelector<HTMLElement>('[data-note]')!;
    expect(wrapper.querySelector('.pm-body > p')!.textContent).toBe('Text');
    expect(wrapper.querySelector('.pm-note')!.textContent).toBe('worth reading twice');
  });

  it('shows the note once it scrolls into view', () => {
    render(
      <Note note="hi" options={{ animate: false }}>
        <p>Text</p>
      </Note>,
    );
    act(() => showAll());
    expect(host.querySelector('.pm-note')!.classList.contains('pm-shown')).toBe(true);
  });

  it('renders a mark inside its anchor, as the element asked for', () => {
    render(
      <p>
        A <Mark as="mark" type="underline">word</Mark>
      </p>,
    );
    const mark = host.querySelector('.pm-mark > mark')!;
    expect(mark.textContent).toBe('word');
  });

  it('renders callout labels beside the figure and draws them', () => {
    render(
      <Callouts as="figure">
        <Callout as="button" label="one clear action">
          Pay
        </Callout>
        <Callout label="a region" at={[50, 50]} r={[10, 10]} />
      </Callouts>,
    );
    const labels = [...host.querySelectorAll('.pm-callouts > .pm-callout-label')].map((l) => l.textContent);
    expect(labels).toEqual(['one clear action', 'a region']);
    expect(host.querySelector('figure > button')!.getAttribute('data-callout')).toBe('one clear action');
    expect(host.querySelectorAll('.pm-ink path')).toHaveLength(4);
  });

  it('updates labels when a callout changes', () => {
    const ui = (label: string) => (
      <Callouts>
        <Callout label={label}>x</Callout>
      </Callouts>
    );
    render(ui('first'));
    render(ui('second'));
    expect(host.querySelector('.pm-callout-label')!.textContent).toBe('second');
    expect(host.querySelectorAll('.pm-callout-label')).toHaveLength(1);
  });
});
