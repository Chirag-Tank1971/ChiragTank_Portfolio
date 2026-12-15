/*
 * Noise (film grain), adapted from React Bits (https://reactbits.dev/animations/noise)
 * by David Haz, MIT + Commons Clause. Changes for this site: settings are
 * synced in an effect (React Compiler lint), the tile is generated once, the
 * grain pauses while the tab is hidden, and CSS lives in styles/reactbits.css.
 */
import { useEffect, useRef } from 'react';

const TILE = 256;
const TAU = Math.PI * 2;
const BLENDS = ['normal', 'overlay', 'soft-light', 'multiply', 'screen', 'difference'];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const generator = (seed) => {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const paintTile = (contrast, colored) => {
  const canvas = document.createElement('canvas');
  canvas.width = TILE;
  canvas.height = TILE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const image = ctx.createImageData(TILE, TILE);
  const data = image.data;
  const random = generator(1013904223);
  const range = 0.5 + contrast * 1.1;
  const sample = () => clamp(0.5 + (random() + random() - 1) * range, 0, 1) * 255;
  for (let i = 0; i < data.length; i += 4) {
    const value = sample();
    data[i] = value;
    data[i + 1] = colored ? sample() : value;
    data[i + 2] = colored ? sample() : value;
    data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
};

const drawSpeck = (ctx, x, y, radius, tone, alpha) => {
  const lobes = 1 + Math.floor(Math.random() * 3);
  for (let k = 0; k < lobes; k++) {
    const ox = x + (Math.random() - 0.5) * radius * 1.4;
    const oy = y + (Math.random() - 0.5) * radius * 1.4;
    const size = radius * (0.55 + Math.random() * 0.5);
    const fill = ctx.createRadialGradient(ox, oy, 0, ox, oy, size);
    fill.addColorStop(0, `rgba(${tone}, ${alpha})`);
    fill.addColorStop(0.55, `rgba(${tone}, ${alpha * 0.85})`);
    fill.addColorStop(1, `rgba(${tone}, 0)`);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(ox, oy, size, 0, TAU);
    ctx.fill();
  }
};

export default function Noise({
  opacity = 0.2,
  size = 1,
  fps = 24,
  blendMode = 'overlay',
  contrast = 0.6,
  colored = false,
  dust = 0,
  fixed = false,
  zIndex,
  className = '',
  style,
}) {
  const rootRef = useRef(null);
  const grainRef = useRef(null);
  const dustRef = useRef(null);
  const wakeRef = useRef(null);
  const settingsRef = useRef(null);
  const blend = BLENDS.includes(blendMode) ? blendMode : 'normal';
  const shownOpacity = clamp(opacity, 0, 1);
  const tileSize = TILE * Math.max(0.5, size);

  useEffect(() => {
    settingsRef.current = {
      opacity: shownOpacity,
      size: Math.max(0.5, size),
      fps: clamp(fps, 0, 60),
      dust: clamp(dust, 0, 1),
    };
    wakeRef.current?.();
  });

  useEffect(() => {
    const grain = grainRef.current;
    if (!grain) return undefined;
    let alive = true;
    let url = '';
    const canvas = paintTile(clamp(contrast, 0, 1), colored);
    canvas?.toBlob((blob) => {
      if (!alive || !blob) return;
      url = URL.createObjectURL(blob);
      grain.style.backgroundImage = `url("${url}")`;
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [contrast, colored]);

  useEffect(() => {
    const root = rootRef.current;
    const grain = grainRef.current;
    const canvas = dustRef.current;
    const ctx = canvas?.getContext('2d');
    if (!root || !grain || !canvas || !ctx) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let raf = 0;
    let last = 0;
    let visible = !document.hidden;
    let alive = true;
    let width = 1;
    let height = 1;

    const paintDust = (s) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!s || s.dust <= 0) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const area = (width * height) / 400000;
      const specks = Math.round(s.dust * 42 * area * (0.6 + Math.random() * 0.8));
      for (let i = 0; i < specks; i++) {
        const light = Math.random() < 0.3;
        drawSpeck(
          ctx,
          Math.random() * width,
          Math.random() * height,
          0.6 + Math.random() ** 2.5 * 3.4,
          light ? '255, 250, 240' : '18, 14, 10',
          0.6 + Math.random() * 0.35
        );
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, root.clientWidth);
      height = Math.max(1, root.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      paintDust(settingsRef.current);
    };

    const tick = (now) => {
      raf = 0;
      if (!alive) return;
      const s = settingsRef.current;
      const rate = reduce || !s ? 0 : s.fps;
      if (rate > 0 && now - last >= 1000 / rate) {
        last = now;
        const span = TILE * s.size;
        grain.style.backgroundPosition = `${(Math.random() * span).toFixed(1)}px ${(Math.random() * span).toFixed(1)}px`;
        paintDust(s);
      }
      if (visible && rate > 0) raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (raf || !alive || !visible) return;
      raf = requestAnimationFrame(tick);
    };
    wakeRef.current = wake;

    const onVisibility = () => {
      visible = !document.hidden;
      wake();
    };
    document.addEventListener('visibilitychange', onVisibility);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(root);
    resize();
    wake();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      wakeRef.current = null;
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className={`noise${fixed ? ' noise--fixed' : ''}${className ? ` ${className}` : ''}`}
      style={{ zIndex, ...style }}
      aria-hidden="true"
    >
      <div
        ref={grainRef}
        className="noise__grain"
        style={{ opacity: shownOpacity, mixBlendMode: blend, backgroundSize: `${tileSize}px ${tileSize}px` }}
      />
      <canvas ref={dustRef} className="noise__dust" />
    </div>
  );
}
