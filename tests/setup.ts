// jsdom has no layout, so stub the observers and media queries penmarks uses.
// Observers record what they watch; tests call `fire` to make things visible.

export const observed: { io: FakeIntersectionObserver[] } = { io: [] };

class FakeIntersectionObserver {
  elements: Element[] = [];
  constructor(private callback: IntersectionObserverCallback) {
    observed.io.push(this);
  }
  observe(el: Element) {
    this.elements.push(el);
  }
  disconnect() {
    this.elements = [];
  }
  unobserve() {}
  takeRecords() {
    return [];
  }
  fire() {
    const entries = this.elements.map((target) => ({ target, isIntersecting: true }) as IntersectionObserverEntry);
    if (entries.length) this.callback(entries, this as unknown as IntersectionObserver);
  }
}

class FakeResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

export let reducedMotion = false;
export function setReducedMotion(value: boolean) {
  reducedMotion = value;
}

// Rough Notation measures its paths to animate them.
Object.assign(SVGElement.prototype, { getTotalLength: () => 100 });

Object.assign(globalThis, {
  IntersectionObserver: FakeIntersectionObserver,
  ResizeObserver: FakeResizeObserver,
  IS_REACT_ACT_ENVIRONMENT: true,
});
window.matchMedia = ((query: string) => ({
  matches: query.includes('reduced-motion') ? reducedMotion : false,
  media: query,
  addEventListener() {},
  removeEventListener() {},
})) as unknown as typeof window.matchMedia;

/** Makes every observed element visible, as if it scrolled into view. */
export function showAll() {
  for (const io of observed.io) io.fire();
}
