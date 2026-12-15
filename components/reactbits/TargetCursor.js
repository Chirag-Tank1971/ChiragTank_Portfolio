/*
 * Target Cursor, adapted from React Bits (https://reactbits.dev/animations/target-cursor)
 * by David Haz, MIT + Commons Clause. Changes for this site:
 *  - labels come from our existing `data-cursor` attribute;
 *  - over the particle figure (roomStore.dotsHover) the reticle opens into a
 *    wide lens with a "click · hold" hint, and grows while the button is held;
 *  - settings are synced in an effect and the fine-pointer check uses
 *    useSyncExternalStore (React Compiler lint rules);
 *  - CSS lives in styles/reactbits.css (pages router: global CSS only in _app);
 *  - springs integrate in fixed substeps so low frame rates stay stable.
 */
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { roomStore } from '../../lib/roomStore';

const CORNER_ANGLES = [0, 90, 180, 270];
const QUARTER = Math.PI / 2;
const DOTS_HINT = 'click · hold';

// Fixed small substeps: the original took 2 steps per frame, which is
// unstable (the reticle flies off-screen) when frames drop below ~30 fps.
const spring = (state, goal, stiffness, damping, dt) => {
  const steps = Math.max(2, Math.ceil(dt / 0.004));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    state.v += (stiffness * (goal - state.x) - damping * state.v) * h;
    state.x += state.v * h;
  }
};

const FINE = '(hover: hover) and (pointer: fine)';
const subscribeFine = (cb) => {
  const mq = window.matchMedia(FINE);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};
const getFine = () => window.matchMedia(FINE).matches;
const getFineServer = () => false;

export default function TargetCursor({
  targetSelector = 'a, button, input, textarea, select, [data-cursor]',
  cursorColor = '#ece9e3',
  cursorColorOnTarget = '#ff6b35',
  spinDuration = 2.4,
  hoverDuration = 0.2,
  parallaxOn = true,
  hideDefaultCursor = true,
  size = 30,
  cornerSize = 9,
  thickness = 2,
  padding = 7,
  matchRadius = true,
  dotSize = 5,
  blendMode = 'normal',
  showLabel = true,
  clickEffect = true,
}) {
  const fine = useSyncExternalStore(subscribeFine, getFine, getFineServer);
  const host = fine ? document.body : null;
  const rootRef = useRef(null);
  const cornerRefs = useRef([]);
  const dotRef = useRef(null);
  const labelRef = useRef(null);
  const wakeRef = useRef(null);
  const settingsRef = useRef(null);

  useEffect(() => {
    settingsRef.current = {
      targetSelector,
      cursorColor,
      cursorColorOnTarget,
      spinDuration,
      hoverDuration: Math.max(0.05, hoverDuration),
      parallaxOn,
      hideDefaultCursor,
      size: Math.max(4, size),
      cornerSize: Math.max(2, cornerSize),
      thickness: Math.max(0.5, thickness),
      padding,
      matchRadius,
      dotSize: Math.max(0, dotSize),
      showLabel,
      clickEffect,
    };
    wakeRef.current?.();
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!host || !root) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const style = document.createElement('style');
    document.head.appendChild(style);

    const pointer = { x: 0, y: 0, inside: false, seen: false, pressed: false };
    const centerX = { x: 0, v: 0 };
    const centerY = { x: 0, v: 0 };
    const halfW = { x: 0, v: 0 };
    const halfH = { x: 0, v: 0 };
    const radius = { x: 0, v: 0 };
    const turn = { x: 0, v: 0 };
    const lock = { x: 0, v: 0 };
    const press = { x: 0, v: 0 };
    const presence = { x: 0, v: 0 };
    const lens = { x: 0, v: 0 }; // 0..1, over the particle figure
    let target = null;
    let targetRadius = 0;
    let quarter = 0;
    let spinSpeed = 0;
    let raf = 0;
    let last = 0;
    let lastLabel = '';
    let lastColor = '';

    const hideCursor = () => {
      const s = settingsRef.current;
      const rule = s && s.hideDefaultCursor && pointer.inside ? 'html, html * { cursor: none !important; }' : '';
      if (style.textContent !== rule) style.textContent = rule;
    };

    const findTarget = (x, y, element) => {
      const s = settingsRef.current;
      const node = element || document.elementFromPoint(x, y);
      return node?.closest?.(s.targetSelector) || null;
    };

    const lockOn = (next) => {
      if (next === target) return;
      target = next;
      if (target) {
        quarter = Math.round(turn.x / QUARTER);
        targetRadius = parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0;
        spinSpeed = 0;
      }
    };

    const frame = (now) => {
      raf = 0;
      const s = settingsRef.current;
      if (!s) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;

      if (target && !target.isConnected) lockOn(null);
      const rect = target ? target.getBoundingClientRect() : null;
      const locked = !!rect && pointer.inside;
      const overDots = !locked && pointer.inside && roomStore.get().dotsHover;
      const snapW = 4.6 / s.hoverDuration;
      const snapK = snapW * snapW;
      const snapC = 2 * 0.62 * snapW;

      spring(presence, pointer.inside ? 1 : 0, 260, 32, dt);
      spring(lock, locked ? 1 : 0, snapK, 2 * snapW, dt);
      spring(press, pointer.pressed && s.clickEffect ? 1 : 0, 900, 40, dt);
      spring(lens, overDots ? 1 : 0, 180, 24, dt);

      let goalX = pointer.x;
      let goalY = pointer.y;
      // Over the dots the reticle opens into a lens, wider still while held.
      const open = overDots ? (pointer.pressed ? 72 : 44) : s.size / 2;
      let goalW = open;
      let goalH = open;
      let goalR = Math.min(2, s.cornerSize / 4);
      if (locked) {
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const lean = s.parallaxOn ? 0.08 : 0;
        goalX = cx + (pointer.x - cx) * lean;
        goalY = cy + (pointer.y - cy) * lean;
        const odd = Math.abs(quarter) % 2 === 1;
        const w = rect.width / 2 + s.padding;
        const h = rect.height / 2 + s.padding;
        goalW = odd ? h : w;
        goalH = odd ? w : h;
        goalR = s.matchRadius ? Math.min(targetRadius + Math.max(0, s.padding), s.cornerSize) : 0;
      }

      if (!pointer.inside && presence.x < 0.01) pointer.seen = false;
      if (!pointer.seen) {
        centerX.x = goalX;
        centerY.x = goalY;
        halfW.x = goalW;
        halfH.x = goalH;
        pointer.seen = pointer.inside;
      }

      const follow = locked ? snapK : 2200;
      const followC = locked ? snapC : 2 * Math.sqrt(2200);
      spring(centerX, goalX, follow, followC, dt);
      spring(centerY, goalY, follow, followC, dt);
      spring(halfW, goalW, snapK, snapC, dt);
      spring(halfH, goalH, snapK, snapC, dt);
      spring(radius, goalR, snapK, 2 * snapW, dt);

      if (locked) {
        spring(turn, quarter * QUARTER, snapK, snapC, dt);
      } else {
        // The lens spins slower, like a scanner settling.
        const base = s.spinDuration > 0 && !reduce ? (Math.PI * 2) / s.spinDuration : 0;
        const speed = base * (1 - lens.x * 0.7);
        spinSpeed += (speed - spinSpeed) * (1 - Math.exp(-dt * 3));
        turn.v = spinSpeed;
        turn.x += spinSpeed * dt;
      }

      const squeeze = 1 - press.x * (overDots ? 0 : 0.14);
      const cos = Math.cos(turn.x);
      const sin = Math.sin(turn.x);
      const w = Math.max(0, halfW.x) * squeeze;
      const h = Math.max(0, halfH.x) * squeeze;
      const local = [
        [-w, -h],
        [w, -h],
        [w, h],
        [-w, h],
      ];
      const r = Math.max(0, Math.min(radius.x, s.cornerSize));
      const degrees = (turn.x * 180) / Math.PI;
      let left = Infinity;
      let top = Infinity;
      cornerRefs.current.forEach((corner, i) => {
        if (!corner) return;
        const [lx, ly] = local[i];
        const x = centerX.x + lx * cos - ly * sin;
        const y = centerY.x + lx * sin + ly * cos;
        left = Math.min(left, x);
        top = Math.min(top, y);
        corner.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${(CORNER_ANGLES[i] + degrees).toFixed(2)}deg)`;
        corner.style.width = `${s.cornerSize}px`;
        corner.style.height = `${s.cornerSize}px`;
        corner.style.borderWidth = `${s.thickness}px 0 0 ${s.thickness}px`;
        corner.style.borderTopLeftRadius = `${r.toFixed(2)}px`;
      });

      const dot = dotRef.current;
      if (dot) {
        const dotScale = 1 - press.x * 0.35;
        dot.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0) translate(-50%, -50%) scale(${dotScale.toFixed(3)})`;
        dot.style.width = `${s.dotSize}px`;
        dot.style.height = `${s.dotSize}px`;
      }

      const label = labelRef.current;
      if (label) {
        let text = '';
        let shown = 0;
        if (s.showLabel && target) {
          text = target.getAttribute('data-cursor') || '';
          shown = text ? Math.max(0, Math.min(1, lock.x)) : 0;
        } else if (s.showLabel && lens.x > 0.02) {
          text = DOTS_HINT;
          shown = Math.max(0, Math.min(1, lens.x)) * (pointer.pressed ? 0 : 1);
        }
        if (text && text !== lastLabel) label.textContent = text;
        if (text) lastLabel = text;
        label.style.transform = `translate3d(${left.toFixed(2)}px, ${(top - 8).toFixed(2)}px, 0) translateY(-100%) translateY(${((1 - shown) * 4).toFixed(2)}px)`;
        label.style.opacity = shown.toFixed(3);
      }

      const tint = Math.max(lock.x, lens.x * 0.85);
      const mix = s.cursorColorOnTarget ? Math.round(Math.max(0, Math.min(1, tint)) * 100) : 0;
      const color = mix ? `color-mix(in oklab, ${s.cursorColorOnTarget} ${mix}%, ${s.cursorColor})` : s.cursorColor;
      if (color !== lastColor) {
        root.style.setProperty('--target-cursor-color', color);
        lastColor = color;
      }
      root.style.opacity = Math.max(0, Math.min(1, presence.x)).toFixed(3);

      const resting =
        !pointer.inside &&
        presence.x < 0.002 &&
        Math.abs(presence.v) < 0.002 &&
        Math.abs(lock.x) < 0.002 &&
        Math.abs(press.x) < 0.002;
      const spinning = pointer.inside && !locked && spinSpeed > 0.0001;
      const moving =
        Math.abs(centerX.v) + Math.abs(centerY.v) + Math.abs(halfW.v) + Math.abs(halfH.v) + Math.abs(turn.v) > 0.01 ||
        Math.abs(goalX - centerX.x) + Math.abs(goalY - centerY.x) > 0.05 ||
        Math.abs(lock.v) + Math.abs(press.v) + Math.abs(presence.v) + Math.abs(lens.v) > 0.001;
      if (!resting && (spinning || moving || locked)) raf = requestAnimationFrame(frame);
      else last = 0;
    };

    const wake = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    wakeRef.current = () => {
      hideCursor();
      wake();
    };
    const unsub = roomStore.subscribe(wake);

    const onPointerMove = (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (!pointer.inside) {
        pointer.inside = true;
        hideCursor();
      }
      lockOn(findTarget(pointer.x, pointer.y, event.target));
      wake();
    };
    const onPointerDown = (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      pointer.pressed = true;
      wake();
    };
    const onPointerUp = () => {
      pointer.pressed = false;
      wake();
    };
    const onLeave = () => {
      pointer.inside = false;
      pointer.pressed = false;
      lockOn(null);
      hideCursor();
      wake();
    };
    const onScroll = () => {
      if (!pointer.inside) return;
      lockOn(findTarget(pointer.x, pointer.y));
      wake();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);

    return () => {
      cancelAnimationFrame(raf);
      wakeRef.current = null;
      unsub();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('scroll', onScroll, { capture: true });
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      style.remove();
    };
  }, [host]);

  if (!host) return null;

  return createPortal(
    <div ref={rootRef} className="target-cursor" style={{ mixBlendMode: blendMode, opacity: 0 }} aria-hidden="true">
      {CORNER_ANGLES.map((angle, i) => (
        <span
          key={angle}
          ref={(element) => {
            cornerRefs.current[i] = element;
          }}
          className="target-cursor__corner"
        />
      ))}
      <span ref={dotRef} className="target-cursor__dot" />
      <span ref={labelRef} className="target-cursor__label" />
    </div>,
    host
  );
}
