import { afterEach, describe, expect, it, vi } from 'vitest';
import { initAmbient } from '../src/scripts/ambient';

type FrameCallback = (now: number) => void;

function stubDom(options: { reduced?: boolean; dpr?: number; withContext?: boolean } = {}) {
  const { reduced = false, dpr = 1, withContext = true } = options;
  const calls = {
    strokes: 0,
    moves: 0,
    lines: 0,
    clears: 0,
    lineYs: [] as number[],
    cancelled: [] as number[],
    frames: [] as FrameCallback[],
    nextFrameId: 1,
    pendingFrames: new Map<number, FrameCallback>(),
    strokeStyles: [] as string[],
    handlers: {} as Record<string, Array<() => void>>,
    resizeCallback: null as null | (() => void),
    observerCallback: null as null | (() => void),
    tokens: { '--border': '#E2DED4', '--accent': '#A6482F', '--text': '#191917' } as Record<string, string>,
  };

  const ctx = {
    clearRect: () => calls.clears++,
    beginPath: vi.fn(),
    moveTo: () => calls.moves++,
    lineTo: (_x: number, y: number) => { calls.lines++; calls.lineYs.push(y); },
    stroke: () => calls.strokes++,
    set strokeStyle(value: string) { calls.strokeStyles.push(value); },
    get strokeStyle() { return calls.strokeStyles.at(-1) ?? ''; },
    set lineWidth(_v: number) {},
  };

  const canvas = {
    dataset: {} as Record<string, string | undefined>,
    getContext: vi.fn(() => (withContext ? ctx : null)),
    width: 0,
    height: 0,
  };

  const doc = {
    getElementById: vi.fn(() => canvas),
    documentElement: {},
    addEventListener: vi.fn((type: string, handler: () => void) => {
      (calls.handlers[type] ??= []).push(handler);
    }),
    removeEventListener: vi.fn(),
    hidden: false,
  };

  const motionListeners = new Set<() => void>();
  const mq = {
    matches: reduced,
    addEventListener: vi.fn((_type: string, handler: () => void) => motionListeners.add(handler)),
    removeEventListener: vi.fn((_type: string, handler: () => void) => motionListeners.delete(handler)),
    setMatches(value: boolean) {
      mq.matches = value;
      motionListeners.forEach((handler) => handler());
    },
  };

  const resizeObserver = { observe: vi.fn(), disconnect: vi.fn() };
  const mutationObserver = { observe: vi.fn(), disconnect: vi.fn() };

  const win = { matchMedia: () => mq, innerWidth: 1200, innerHeight: 800, devicePixelRatio: dpr };
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', doc);
  vi.stubGlobal('getComputedStyle', () => ({
    getPropertyValue: (name: string) => calls.tokens[name] ?? '',
  }));
  vi.stubGlobal('requestAnimationFrame', (cb: FrameCallback) => {
    const id = calls.nextFrameId++;
    calls.pendingFrames.set(id, cb);
    calls.frames.push(cb);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    calls.cancelled.push(id);
    const cb = calls.pendingFrames.get(id);
    if (cb) {
      const index = calls.frames.indexOf(cb);
      if (index >= 0) calls.frames.splice(index, 1);
      calls.pendingFrames.delete(id);
    }
  });
  vi.stubGlobal('ResizeObserver', class {
    constructor(cb: () => void) { calls.resizeCallback = cb; }
    observe = resizeObserver.observe;
    disconnect = resizeObserver.disconnect;
  });
  vi.stubGlobal('MutationObserver', class {
    constructor(cb: () => void) { calls.observerCallback = cb; }
    observe = mutationObserver.observe;
    disconnect = mutationObserver.disconnect;
  });

  const advance = (now: number) => {
    const frame = calls.frames.shift();
    if (!frame) return;
    for (const [id, cb] of calls.pendingFrames) {
      if (cb === frame) { calls.pendingFrames.delete(id); break; }
    }
    frame(now);
  };
  const setHidden = (hidden: boolean) => {
    doc.hidden = hidden;
    (calls.handlers.visibilitychange ?? []).forEach((handler) => handler());
  };
  const dispatch = (type: string) => {
    (calls.handlers[type] ?? []).forEach((handler) => handler());
  };
  const setViewport = (width: number, height: number) => {
    win.innerWidth = width;
    win.innerHeight = height;
    calls.resizeCallback?.();
  };

  return { calls, canvas, doc, mq, resizeObserver, mutationObserver, advance, setHidden, dispatch, setViewport };
}

afterEach(() => vi.unstubAllGlobals());

describe('initAmbient', () => {
  it('returns null and never draws under reduced motion', () => {
    const env = stubDom({ reduced: true });
    expect(initAmbient(env.doc as unknown as Document)).toBeNull();
    expect(env.canvas.getContext).not.toHaveBeenCalled();
    expect(env.calls.frames).toHaveLength(0);
  });

  it('draws contour lines with a 24fps time gate', () => {
    const env = stubDom();
    const stop = initAmbient(env.doc as unknown as Document);
    expect(stop).toBeTypeOf('function');
    env.advance(16);
    expect(env.calls.strokes).toBe(0);
    env.advance(60);
    expect(env.calls.strokes).toBeGreaterThan(0);
    expect(env.calls.moves).toBeGreaterThan(0);
    expect(env.calls.lines).toBeGreaterThan(0);
    expect(env.calls.clears).toBeGreaterThan(0);
    stop?.();
  });

  it('caps device pixel ratio at 1.5', () => {
    const env = stubDom({ dpr: 3 });
    const stop = initAmbient(env.doc as unknown as Document);
    expect(env.canvas.width).toBe(1800);
    expect(env.canvas.height).toBe(1200);
    stop?.();
  });

  it('pauses on visibilitychange and resumes when visible', () => {
    const env = stubDom();
    const stop = initAmbient(env.doc as unknown as Document);
    env.setHidden(true);
    expect(env.calls.cancelled.length).toBeGreaterThan(0);
    const scheduled = env.calls.frames.length;
    env.setHidden(false);
    expect(env.calls.frames.length).toBeGreaterThan(scheduled);
    stop?.();
  });

  it('stops cleanly and refuses a second loop on the same canvas', () => {
    const env = stubDom();
    const stop = initAmbient(env.doc as unknown as Document);
    expect(initAmbient(env.doc as unknown as Document)).toBeNull();
    expect(env.canvas.dataset.ambientBound).toBe('1');
    stop?.();
    expect(env.calls.cancelled.length).toBeGreaterThan(0);
    expect(env.canvas.dataset.ambientBound).toBeUndefined();
    expect(env.resizeObserver.disconnect).toHaveBeenCalled();
    expect(env.mutationObserver.disconnect).toHaveBeenCalled();
  });

  it('re-reads palette tokens on a .dark class mutation', () => {
    const env = stubDom();
    const stop = initAmbient(env.doc as unknown as Document);
    env.advance(60);
    const before = env.calls.strokeStyles.at(-1);
    env.calls.tokens['--text'] = '#EFECE4';
    env.calls.observerCallback?.();
    env.advance(120);
    expect(env.calls.strokeStyles.at(-1)).not.toBe(before);
    stop?.();
  });

  it('stops when reduced motion is enabled mid-session', () => {
    const env = stubDom();
    const stop = initAmbient(env.doc as unknown as Document);
    env.mq.setMatches(true);
    expect(env.calls.cancelled.length).toBeGreaterThan(0);
    expect(env.canvas.dataset.ambientBound).toBeUndefined();
    stop?.();
  });

  it('returns null without a 2D context', () => {
    const env = stubDom({ withContext: false });
    expect(initAmbient(env.doc as unknown as Document)).toBeNull();
    expect(env.canvas.dataset.ambientBound).toBeUndefined();
    expect(env.calls.frames).toHaveLength(0);
  });

  it('restarts with the current palette after reduced motion is disabled', () => {
    const env = stubDom();
    const first = initAmbient(env.doc as unknown as Document);
    env.mq.setMatches(true);
    first?.();
    env.calls.tokens['--text'] = '#EFECE4';
    env.mq.setMatches(false);
    const restart = initAmbient(env.doc as unknown as Document);
    expect(restart).toBeTypeOf('function');
    env.advance(120);
    expect(env.calls.strokes).toBeGreaterThan(0);
    expect(env.calls.strokeStyles.at(-1)).toContain('239,236,228');
    restart?.();
  });

  it('never schedules frames while hidden', () => {
    const env = stubDom();
    const stop = initAmbient(env.doc as unknown as Document);
    env.setHidden(true);
    expect(env.calls.frames).toHaveLength(0);
    env.advance(60);
    expect(env.calls.frames).toHaveLength(0);
    expect(env.calls.strokes).toBe(0);
    stop?.();
  });

  it('clears the canvas on stop and never draws after stopping', () => {
    const env = stubDom();
    const stop = initAmbient(env.doc as unknown as Document);
    env.advance(60);
    const strokes = env.calls.strokes;
    const clears = env.calls.clears;
    stop?.();
    expect(env.calls.clears).toBeGreaterThan(clears);
    env.advance(120);
    expect(env.calls.strokes).toBe(strokes);
    expect(env.calls.frames).toHaveLength(0);
  });

  it('refuses duplicate starts from repeated visible events', () => {
    const env = stubDom();
    const stop = initAmbient(env.doc as unknown as Document);
    const scheduled = env.calls.frames.length;
    env.setHidden(false);
    env.setHidden(false);
    expect(env.calls.frames.length).toBe(scheduled);
    stop?.();
  });

  it('re-reads palette tokens on astro:after-swap', () => {
    const env = stubDom();
    const stop = initAmbient(env.doc as unknown as Document);
    env.advance(60);
    const before = env.calls.strokeStyles.at(-1);
    env.calls.tokens['--text'] = '#EFECE4';
    env.dispatch('astro:after-swap');
    env.advance(120);
    expect(env.calls.strokeStyles.at(-1)).not.toBe(before);
    stop?.();
  });

  it('resizes without crashing on a tiny viewport', () => {
    const env = stubDom();
    const stop = initAmbient(env.doc as unknown as Document);
    expect(() => env.setViewport(320, 480)).not.toThrow();
    expect(env.canvas.width).toBe(320);
    expect(env.canvas.height).toBe(480);
    env.advance(60);
    expect(env.calls.strokes).toBeGreaterThan(0);
    stop?.();
  });

  it('draws contours that are actually perceptible on warm paper', () => {
    const env = stubDom();
    const stop = initAmbient(env.doc as unknown as Document);
    env.advance(60);
    const paper = [0xF7, 0xF5, 0xF0];
    const differences = env.calls.strokeStyles.map((style) => {
      const parts = /rgba\((\d+),(\d+),(\d+),([\d.]+)\)/.exec(style);
      if (!parts) return 0;
      return Math.max(
        ...[1, 2, 3].map((i) => Math.abs(Number(parts[i]) - paper[i - 1]) * Number(parts[4]))
      );
    });
    expect(Math.max(...differences)).toBeGreaterThanOrEqual(12);
    stop?.();
  });

  it('moves contour geometry within a few seconds', () => {
    const env = stubDom();
    const stop = initAmbient(env.doc as unknown as Document);
    env.advance(60);
    const first = [...env.calls.lineYs];
    env.calls.lineYs.length = 0;
    env.advance(2060);
    const moved = env.calls.lineYs.some((y, i) => Math.abs(y - (first[i] ?? y)) >= 2);
    expect(moved).toBe(true);
    stop?.();
  });
});
