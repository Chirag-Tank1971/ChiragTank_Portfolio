import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

/* --------------------------------------------------------------------------
   Text that turns into data: when the text changes, the old words crumble
   into dots (sampled from the real glyph pixels) that arc across the screen
   into the particle figure; the new words then fade in one by one.
   One shared fixed canvas draws every burst; it removes itself when idle.
   -------------------------------------------------------------------------- */

let canvas = null;
let ctx = null;
let parts = [];
let raf = 0;
let last = 0;

function ensureCanvas() {
  if (canvas) return;
  canvas = document.createElement('canvas');
  canvas.className = 'rr-dissolve';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  ctx = canvas.getContext('2d');
}

function sizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const easeIn = (k) => k * k * k;
const bez = (a, b, c, k) => (1 - k) * (1 - k) * a + 2 * (1 - k) * k * b + k * k * c;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  sizeCanvas();
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  const alive = [];
  // Two passes so the colour changes cost one fillStyle each.
  for (const pass of [0, 1]) {
    for (const p of parts) {
      if (pass === 0) p.age += dt;
      const k = (p.age - p.delay) / p.dur;
      if (k >= 1) continue;
      if (pass === 0) alive.push(p);
      const kk = Math.max(0, k);
      const late = kk > 0.45;
      if (late !== (pass === 1)) continue;
      ctx.fillStyle = late ? p.accent : p.ink;
      const e = easeIn(kk);
      // A short crumble downwards, then the arc to the figure.
      const fall = kk < 0.2 ? Math.sin((kk / 0.2) * Math.PI) * p.drop : 0;
      const x = bez(p.x, p.cx, p.tx, e);
      const y = bez(p.y, p.cy, p.ty, e) + fall;
      const size = p.size * (1 - kk * 0.55);
      ctx.globalAlpha = kk > 0.8 ? (1 - kk) / 0.2 : 1;
      ctx.fillRect(x, y, size, size);
    }
  }
  ctx.globalAlpha = 1;
  parts = alive;
  if (parts.length) raf = requestAnimationFrame(frame);
  else {
    raf = 0;
    canvas.remove();
    canvas = null;
    ctx = null;
  }
}

/* Turn every word span inside `el` into dots flying to `target` [x, y]. */
export function dissolve(el, target) {
  const box = el.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const style = getComputedStyle(el);
  const ink = style.color;
  const accent = style.getPropertyValue('--accent').trim() || ink;
  const fontSize = parseFloat(style.fontSize);

  // Draw the words where they sit, then read back the pixels.
  const off = document.createElement('canvas');
  off.width = Math.ceil(box.width);
  off.height = Math.ceil(box.height);
  const o = off.getContext('2d', { willReadFrequently: true });
  o.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  o.textBaseline = 'top';
  o.fillStyle = '#000';
  el.querySelectorAll('span').forEach((s) => {
    const r = s.getBoundingClientRect();
    o.fillText(s.textContent, r.left - box.left, r.top - box.top + (r.height - fontSize) / 2);
  });
  const data = o.getImageData(0, 0, off.width, off.height).data;

  const [tx, ty] = target;
  const step = 2;
  const born = [];
  for (let y = 0; y < off.height; y += step) {
    for (let x = 0; x < off.width; x += step) {
      if (data[(y * off.width + x) * 4 + 3] < 120 || Math.random() < 0.25) continue;
      const sx = box.left + x;
      const sy = box.top + y;
      born.push({
        x: sx,
        y: sy,
        // Each dot bows up or down on its way, so the stream fans out.
        cx: sx + (tx - sx) * 0.35 + (Math.random() - 0.5) * 160,
        cy: sy + (ty - sy) * 0.2 - 40 - Math.random() * 140,
        tx: tx + (Math.random() - 0.5) * 90,
        ty: ty + (Math.random() - 0.5) * 120,
        drop: 4 + Math.random() * 10,
        size: 1.6 + Math.random() * 1.2,
        // Crumbles left to right, line by line.
        delay: (x / off.width) * 0.32 + (y / off.height) * 0.12 + Math.random() * 0.08,
        dur: 0.95 + Math.random() * 0.45,
        age: 0,
        ink,
        accent,
      });
    }
  }
  if (!born.length) return;
  ensureCanvas();
  parts = parts.concat(born);
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
}

/* A paragraph whose text dissolves into `target()` whenever it changes. */
export function DissolveText({ text, className, target }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(text);

  useEffect(() => {
    if (text === shown) return undefined;
    if (ref.current && !reduce) dissolve(ref.current, target());
    // Swap on the next frame, once the dots have taken the words' place.
    const id = requestAnimationFrame(() => setShown(text));
    return () => cancelAnimationFrame(id);
  }, [text, shown, reduce, target]);

  return (
    <p ref={ref} key={shown} className={`${className} rr-dissolve-in`}>
      {shown.split(' ').map((w, i) => (
        <span key={i} style={{ '--i': i }}>
          {w}{' '}
        </span>
      ))}
    </p>
  );
}
