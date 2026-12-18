// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setReducedMotion } from './setup';
import {
  DEFAULTS,
  chooseNoteLayout,
  jitter,
  labelStyle,
  leadPath,
  loopPath,
  markConfig,
  markPadding,
  onFontsLoaded,
  resolveOptions,
  smoothPath,
} from '../src/core';

const numbers = (d: string) => d.match(/-?\d+(\.\d+)?/g)!.map(Number);

describe('callout shapes', () => {
  it('gives each label the same jitter every time, within its range', () => {
    for (let i = 0; i < 20; i++) {
      const j = jitter(i);
      expect(jitter(i)).toEqual(j);
      expect(j.dx).toBeGreaterThanOrEqual(0);
      expect(j.dx).toBeLessThanOrEqual(14);
      expect(j.dy).toBeGreaterThanOrEqual(0);
      expect(j.dy).toBeLessThanOrEqual(7);
      expect(Math.abs(j.tilt)).toBeLessThanOrEqual(1.2);
    }
  });

  it('turns jitter into CSS variables', () => {
    const j = jitter(3);
    expect(labelStyle(3)).toEqual({ '--i': 3, '--dx': `${j.dx}px`, '--tilt': `${j.tilt}deg` });
  });

  it('joins points with curves through their midpoints', () => {
    expect(smoothPath([[0, 0], [10, 0], [10, 10]])).toBe('M0.0,0.0 Q10.0,0.0 10.0,5.0 L10.0,10.0');
  });

  it('draws a loop a little more than once around its centre', () => {
    const d = loopPath(100, 50, 40, 20, 0.4);
    expect(d.startsWith('M')).toBe(true);
    expect(d.match(/Q/g)).toHaveLength(63);
    const values = numbers(d);
    expect(values.every(Number.isFinite)).toBe(true);
    const xs = values.filter((_, k) => k % 2 === 0);
    const ys = values.filter((_, k) => k % 2 === 1);
    expect(Math.min(...xs)).toBeLessThan(100 - 40 * 0.9);
    expect(Math.max(...xs)).toBeGreaterThan(100 + 40 * 0.9);
    expect(Math.min(...ys)).toBeLessThan(50 - 20 * 0.9);
    expect(Math.max(...ys)).toBeGreaterThan(50 + 20 * 0.9);
  });

  it('starts a leader line at the label and ends it just outside the loop', () => {
    const d = leadPath(300, 40, 100, 50, 40, 20, 1);
    const [x0, y0] = numbers(d);
    expect([x0, y0]).toEqual([300, 40]);
    const values = numbers(d);
    const [ex, ey] = values.slice(-4, -2);
    const edge = Math.hypot((ex - 100) / 40, (ey - 50) / 20);
    expect(edge).toBeGreaterThan(1);
    expect(edge).toBeLessThan(1.4);
  });
});

describe('marks', () => {
  it('uses the marker yellow for highlights', () => {
    const c = markConfig({}, 'text', DEFAULTS);
    expect(c.type).toBe('highlight');
    expect(c.color).toBe(DEFAULTS.highlightColor);
    expect(c.animationDuration).toBe(DEFAULTS.highlightDuration);
  });

  it('picks other marks a colour by text length', () => {
    const text = 'abcde';
    const c = markConfig({ type: 'circle' }, text, DEFAULTS);
    expect(c.color).toBe(DEFAULTS.markColors[text.length % DEFAULTS.markColors.length]);
    expect(c.animationDuration).toBe(DEFAULTS.markDuration);
    expect(c.strokeWidth).toBe(DEFAULTS.markStrokeWidth);
  });

  it('lets a mark override colour, width, padding, passes and duration', () => {
    const c = markConfig(
      { type: 'box', color: 'red', strokeWidth: 3, padding: 2, iterations: 1, duration: 100 },
      'x',
      DEFAULTS,
    );
    expect(c).toMatchObject({ color: 'red', strokeWidth: 3, padding: 2, iterations: 1, animationDuration: 100 });
  });

  it('pads wider on wide windows', () => {
    vi.stubGlobal('innerWidth', DEFAULTS.wide + 1);
    expect(markPadding(DEFAULTS)).toEqual([4, 6]);
    vi.stubGlobal('innerWidth', DEFAULTS.wide);
    expect(markPadding(DEFAULTS)).toEqual([6, 4]);
    vi.unstubAllGlobals();
  });
});

describe('options', () => {
  afterEach(() => setReducedMotion(false));

  it('fills in defaults', () => {
    expect(resolveOptions({ gap: 10 })).toEqual({ ...DEFAULTS, gap: 10 });
  });

  it('turns animation off for reduced motion', () => {
    setReducedMotion(true);
    expect(resolveOptions().animate).toBe(false);
  });
});

describe('note layout', () => {
  function wrapperAt(right: number, width: number) {
    const el = document.createElement('div');
    el.getBoundingClientRect = () => ({ right, width }) as DOMRect;
    return el;
  }

  function withViewport(width: number, run: () => void) {
    const spy = vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(width);
    run();
    spy.mockRestore();
  }

  it('puts the note beside the text when the margin has room', () => {
    withViewport(1440, () => {
      const el = wrapperAt(1000, 600);
      expect(chooseNoteLayout(el, DEFAULTS)).toBe('side');
      expect(el.dataset.noteLayout).toBe('side');
      expect(el.style.getPropertyValue('--pm-note-w')).toBe(`${DEFAULTS.noteWidth}px`);
    });
  });

  it('narrows a side note to the room there is', () => {
    withViewport(1200, () => {
      const el = wrapperAt(1000, 600);
      expect(chooseNoteLayout(el, DEFAULTS)).toBe('side');
      expect(el.style.getPropertyValue('--pm-note-w')).toBe(`${1200 - DEFAULTS.edge - 1000 - DEFAULTS.gap}px`);
    });
  });

  it('moves the note under the text when the margin is too narrow', () => {
    withViewport(1100, () => {
      const el = wrapperAt(1000, 600);
      expect(chooseNoteLayout(el, DEFAULTS)).toBe('below');
      expect(el.dataset.noteLayout).toBe('below');
    });
  });
});

describe('fonts', () => {
  it('calls back when fonts finish loading, until stopped', () => {
    const fonts = new EventTarget();
    Object.defineProperty(document, 'fonts', { value: fonts, configurable: true });
    const callback = vi.fn();
    const stop = onFontsLoaded(callback);
    fonts.dispatchEvent(new Event('loadingdone'));
    stop();
    fonts.dispatchEvent(new Event('loadingdone'));
    expect(callback).toHaveBeenCalledTimes(1);
    delete (document as { fonts?: unknown }).fonts;
  });

  it('does nothing where the browser has no font loading API', () => {
    expect(() => onFontsLoaded(() => {})()).not.toThrow();
  });
});
