const LINE_COUNT = 6;
const FRAME_MS = 1000 / 24;
const PERIODS_MS = [40, 53, 67, 74, 82, 90].map((seconds) => seconds * 1000);
const ACCENT_LINE = 2;
const MAX_DPR = 1.5;

interface Palette {
  ink: string;
  accent: string;
}

function toRgba(hex: string, alpha: number): string {
  const match = /^#?([\da-f]{6})$/i.exec(hex.trim());
  if (!match) return `rgba(128,128,128,${alpha})`;
  const value = parseInt(match[1], 16);
  return `rgba(${(value >> 16) & 255},${(value >> 8) & 255},${value & 255},${alpha})`;
}

function readPalette(doc: Document): Palette {
  const styles = getComputedStyle(doc.documentElement);
  return {
    ink: styles.getPropertyValue('--text').trim() || '#191917',
    accent: styles.getPropertyValue('--accent').trim() || '#A6482F',
  };
}

function drawContours(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  now: number,
  palette: Palette
): void {
  ctx.clearRect(0, 0, width, height);
  const step = Math.max(16, width / 60);

  for (let i = 0; i < LINE_COUNT; i++) {
    const phase = (now / PERIODS_MS[i]) * Math.PI * 2 + i * 0.7;
    const baseY = height * ((i + 1) / (LINE_COUNT + 1));
    ctx.beginPath();
    ctx.lineWidth = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    ctx.strokeStyle =
      i === ACCENT_LINE
        ? toRgba(palette.accent, 0.075)
        : toRgba(palette.ink, 0.055 + (i % 3) * 0.012);

    for (let x = 0; x <= width + step; x += step) {
      const y =
        baseY +
        Math.sin((x / width) * Math.PI * 2 + phase) * height * 0.045 +
        Math.sin((x / width) * Math.PI * 4 - phase * 0.6) * height * 0.018;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

/**
 * Starts the ambient canvas flow field. Returns a stop function, or null when
 * the layer is absent, already bound, reduced motion is requested, or the 2D
 * context is unavailable.
 */
export function initAmbient(doc: Document = document): (() => void) | null {
  const canvas = doc.getElementById('ambient-canvas') as HTMLCanvasElement | null;
  if (!canvas || canvas.dataset.ambientBound === '1') return null;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return null;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  canvas.dataset.ambientBound = '1';

  let palette = readPalette(doc);
  let frameId = 0;
  let lastFrame = 0;
  let stopped = false;
  let resizeObserver: ResizeObserver | null = null;
  let mutationObserver: MutationObserver | null = null;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
  };

  const frame = (now: number) => {
    frameId = 0;
    if (stopped || doc.hidden || motion.matches) return;
    if (now - lastFrame >= FRAME_MS) {
      lastFrame = now;
      drawContours(ctx, canvas.width, canvas.height, now, palette);
    }
    start();
  };

  const start = () => {
    if (stopped || frameId || doc.hidden || motion.matches) return;
    frameId = requestAnimationFrame(frame);
  };

  const onVisibilityChange = () => {
    if (doc.hidden || motion.matches) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    } else {
      start();
    }
  };

  const onMotionChange = () => {
    if (motion.matches) stop();
  };

  const onThemeSwap = () => {
    palette = readPalette(doc);
  };

  const stop = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frameId);
    frameId = 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    resizeObserver?.disconnect();
    mutationObserver?.disconnect();
    doc.removeEventListener('visibilitychange', onVisibilityChange);
    doc.removeEventListener('astro:after-swap', onThemeSwap);
    motion.removeEventListener('change', onMotionChange);
    delete canvas.dataset.ambientBound;
  };

  resize();
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(doc.documentElement);
  }
  if (typeof MutationObserver !== 'undefined') {
    mutationObserver = new MutationObserver(() => {
      palette = readPalette(doc);
    });
    mutationObserver.observe(doc.documentElement, { attributes: true, attributeFilter: ['class'] });
  }

  doc.addEventListener('visibilitychange', onVisibilityChange);
  doc.addEventListener('astro:after-swap', onThemeSwap);
  motion.addEventListener('change', onMotionChange);
  start();

  return stop;
}
