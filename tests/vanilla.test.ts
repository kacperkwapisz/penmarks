// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { showAll } from './setup';
import { init } from '../src/index';

beforeEach(() => {
  document.body.innerHTML = `
    <div data-note="worth reading twice">
      <p>Some text with a <mark data-mark>marker</mark> and <span data-mark="circle">a circle</span>.</p>
    </div>
    <figure data-callouts>
      <button data-callout="one clear action">Pay</button>
      <span data-callout="a region" data-at="50,50" data-r="10,10"></span>
    </figure>`;
});

describe('init', () => {
  it('wraps marks so their drawings move with the text', () => {
    init();
    const marks = document.querySelectorAll('[data-mark]');
    expect(marks).toHaveLength(2);
    marks.forEach((m) => expect(m.parentElement!.className).toBe('pm-mark'));
  });

  it('splits a note into its text and the handwritten line', () => {
    init();
    const wrapper = document.querySelector<HTMLElement>('[data-note]')!;
    expect(wrapper.querySelector(':scope > .pm-body > p')).not.toBeNull();
    expect(wrapper.querySelector(':scope > .pm-note')!.textContent).toBe('worth reading twice');
    expect(['side', 'below']).toContain(wrapper.dataset.noteLayout);
  });

  it('adds a drawing layer and one label per callout', () => {
    init();
    const container = document.querySelector('.pm-callouts')!;
    expect(container.querySelector(':scope > figure > svg.pm-ink')).not.toBeNull();
    const labels = [...container.querySelectorAll(':scope > .pm-callout-label')].map((l) => l.textContent);
    expect(labels).toEqual(['one clear action', 'a region']);
  });

  it('draws a loop and a line per callout', () => {
    init();
    expect(document.querySelectorAll('.pm-ink path')).toHaveLength(4);
  });

  it('shows the note once it scrolls into view', () => {
    init(document, { animate: false });
    const note = document.querySelector('.pm-note')!;
    expect(note.classList.contains('pm-shown')).toBe(false);
    showAll();
    expect(note.classList.contains('pm-shown')).toBe(true);
  });

  it('can run twice without doubling anything', () => {
    init().destroy();
    init();
    expect(document.querySelectorAll('.pm-note')).toHaveLength(1);
    expect(document.querySelectorAll('.pm-callouts')).toHaveLength(1);
    expect(document.querySelectorAll('.pm-callout-label')).toHaveLength(2);
  });

  it('removes the callout drawings on destroy', () => {
    const marks = init();
    marks.destroy();
    expect(document.querySelectorAll('.pm-ink path')).toHaveLength(0);
  });

  it('adds its styles once', () => {
    init();
    init();
    expect(document.querySelectorAll('#penmarks-style')).toHaveLength(1);
  });
});
