import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { STICKERS, DieCut } from './StickerName';
import { sfx } from '../../lib/sfx';

/* --------------------------------------------------------------------------
   The Approach section's sticker rain: as you scroll through the pinned
   section, big stickers fall in from above one by one and pile up around
   the headline. Scrolling back lifts them out again. On a mouse you can
   pick one up and toss it aside.
   -------------------------------------------------------------------------- */

// [art index, left %, top %, size px, tilt °, start of fall (0–1 of the section)]
// The first ten are the ones phones get, so they spread over the whole screen.
const DROPS = [
  [0, 14, 22, 230, -12, 0.06],
  [7, 84, 74, 250, 9, 0.11],
  [1, 82, 22, 210, 14, 0.16],
  [6, 17, 78, 240, -6, 0.21],
  [3, 50, 19, 170, 5, 0.26],
  [8, 52, 88, 200, -9, 0.31],
  [4, 33, 30, 160, 11, 0.36],
  [2, 67, 70, 170, -14, 0.41],
  [9, 92, 46, 190, 7, 0.46],
  [5, 7, 50, 180, -10, 0.51],
  [6, 68, 27, 150, -4, 0.55],
  [0, 32, 70, 160, 13, 0.59],
  [3, 25, 16, 140, -8, 0.63],
  [1, 70, 93, 150, 6, 0.67],
  [9, 4, 26, 150, 10, 0.71],
  [7, 96, 90, 160, -11, 0.75],
  [2, 95, 24, 140, 12, 0.79],
  [8, 6, 92, 150, -5, 0.83],
];

const media = (q) => (cb) => {
  const mq = window.matchMedia(q);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};
const useMedia = (q) =>
  useSyncExternalStore(
    media(q),
    () => window.matchMedia(q).matches,
    () => false
  );

const FALL = 0.07; // share of the section's scroll one fall takes

const HOLD_MS = 650; // how long a press takes to blow a sticker up
const BACK_MS = 3200; // when a burst sticker grows back

function Drop({ drop, progress, scale, canDrag, reduce, pin, onBurst }) {
  const [art, left, top, size, tilt, at] = drop;
  const Art = STICKERS[art][0];
  const grab = useRef(null);
  const press = useRef(null); // { x, y, anim } while held
  const back = useRef(0);
  const [gone, setGone] = useState(false);
  // 0..1 while held: the sticker swells and shakes harder until it bursts.
  const charge = useMotionValue(0);
  const swell = useTransform(charge, (v) => 1 + v * v * 0.4);
  const shake = useTransform(charge, (v) => Math.sin(v * 70) * v * 7);

  useEffect(() => () => clearTimeout(back.current), []);

  const cancel = () => {
    if (!press.current) return;
    press.current.anim.stop();
    press.current.hush();
    press.current = null;
    animate(charge, 0, { type: 'spring', stiffness: 500, damping: 18 });
  };
  const onPointerDown = (e) => {
    if (gone) return;
    // A rising whine while it charges; only once a press lasts a moment,
    // so plain clicks and drags stay quiet.
    let hush = () => {};
    const wait = setTimeout(() => {
      hush = sfx.charge(HOLD_MS - 150);
    }, 150);
    const stopSound = () => {
      clearTimeout(wait);
      hush();
    };
    const anim = animate(charge, 1, {
      duration: HOLD_MS / 1000,
      ease: 'easeIn',
      onComplete: () => {
        stopSound();
        press.current = null;
        const r = grab.current.getBoundingClientRect();
        onBurst({ cx: r.left + r.width / 2, cy: r.top + r.height / 2, size: r.width, art });
        charge.jump(0);
        setGone(true);
        clearTimeout(back.current);
        back.current = setTimeout(() => setGone(false), BACK_MS);
      },
    });
    press.current = { x: e.clientX, y: e.clientY, anim, hush: stopSound };
  };
  const onPointerMove = (e) => {
    const p = press.current;
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) cancel();
  };
  // 0 = above the screen, 1 = landed; the spring gives it a little bounce.
  const raw = useTransform(progress, [at, at + FALL], [0, 1], { clamp: true });
  const t = useSpring(raw, { stiffness: 260, damping: 16, mass: 0.7 });
  const y = useTransform(t, (v) => `${(v - 1) * 130}vh`);
  const rotate = useTransform(t, [0, 1], [tilt * 4, tilt]);
  // A squash as it hits the pile.
  const scaleY = useTransform(t, [0, 0.92, 1, 1.06], [1.06, 1.06, 1, 0.9]);
  const opacity = useTransform(raw, [0, 0.4], [0, 1]);
  // A thud as it lands (scrolling down only).
  const wasDown = useRef(false);
  useMotionValueEvent(raw, 'change', (v) => {
    const down = v >= 1;
    if (down && !wasDown.current) sfx.slap(size / 200);
    wasDown.current = down;
  });

  const px = Math.round(size * scale);
  return (
    <motion.div
      className="rr-rain-stk"
      style={
        reduce
          ? { left: `${left}%`, top: `${top}%`, width: px, height: px, rotate: tilt, opacity }
          : { left: `${left}%`, top: `${top}%`, width: px, height: px, y, rotate, scaleY }
      }
    >
      <motion.div
        ref={grab}
        className="rr-rain-grab"
        drag={canDrag && !gone}
        dragConstraints={pin}
        dragElastic={0.2}
        dragTransition={{ power: 0.35, timeConstant: 220 }}
        whileDrag={{ scale: 1.08, rotate: tilt > 0 ? -6 : 6, zIndex: 3 }}
        onDragStart={cancel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onPointerLeave={cancel}
        onContextMenu={(e) => e.preventDefault()}
      >
        <motion.div
          className="rr-rain-charge"
          style={{ scale: swell, rotate: shake }}
          initial={false}
          animate={gone ? { opacity: 0 } : { opacity: 1 }}
          transition={gone ? { duration: 0 } : { duration: 0.3 }}
        >
          <motion.svg
            viewBox="0 0 100 100"
            initial={false}
            animate={{ scale: gone ? 0 : 1 }}
            transition={gone ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 14 }}
          >
            <g filter="url(#rr-die-rain)">
              <Art />
            </g>
          </motion.svg>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

/* A sticker that pops out where you clicked, hops up, then drops off the
   bottom of the screen with a spin. */
function Pop({ pop, reduce, onDone }) {
  const Art = STICKERS[pop.art][0];
  const base = { left: pop.x, top: pop.y, width: pop.size, height: pop.size };
  if (reduce) {
    return (
      <motion.div
        className="rr-rain-pop"
        style={base}
        initial={{ scale: 0, opacity: 1, rotate: pop.rot }}
        animate={{ scale: [0, 1, 1], opacity: [1, 1, 0] }}
        transition={{ duration: 0.9, times: [0, 0.2, 1] }}
        onAnimationComplete={() => onDone(pop.id)}
      >
        <svg viewBox="0 0 100 100">
          <g filter="url(#rr-die-rain)">
            <Art />
          </g>
        </svg>
      </motion.div>
    );
  }
  return (
    <motion.div
      className="rr-rain-pop"
      style={base}
      initial={{ scale: pop.from, x: 0, y: 0, rotate: 0 }}
      animate={{
        scale: [pop.from, 1.25, 1],
        x: [0, pop.dx * 0.45, pop.dx],
        y: [0, -pop.hop, pop.fall],
        rotate: [0, pop.rot * 0.4, pop.rot * 2.2],
      }}
      transition={{
        scale: { duration: 0.35, times: [0, 0.6, 1], ease: 'easeOut' },
        x: { duration: pop.t, times: [0, 0.28, 1], ease: 'linear' },
        y: { duration: pop.t, times: [0, 0.28, 1], ease: ['easeOut', 'easeIn'] },
        rotate: { duration: pop.t, ease: 'easeIn' },
      }}
      onAnimationComplete={() => onDone(pop.id)}
    >
      <svg viewBox="0 0 100 100">
        <g filter="url(#rr-die-rain)">
          <Art />
        </g>
      </svg>
    </motion.div>
  );
}

const MAX_POPS = 36;

export default function StickerRain({ target }) {
  const reduce = useReducedMotion();
  const mobile = useMedia('(max-width: 760px)');
  const fine = useMedia('(pointer: fine)');
  const pin = useRef(null);
  const nextId = useRef(0);
  const lastBurst = useRef(-1e9);
  const [pops, setPops] = useState([]);
  const { scrollYProgress } = useScroll({ target, offset: ['start start', 'end end'] });
  const drops = mobile ? DROPS.slice(0, 10) : DROPS;
  const scale = mobile ? 0.55 : 1;

  // A click (not a scroll, not a sticker drag) pops a few stickers out of the cursor.
  const onClick = (e) => {
    // On a mouse the landed stickers are for dragging; on touch they pop too.
    if (fine && !reduce && e.target.closest('.rr-rain-grab')) return;
    // The release that ends a hold-to-burst is not a click.
    if (performance.now() - lastBurst.current < 500) return;
    const rect = pin.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const count = mobile ? 2 : 3;
    const born = Array.from({ length: count }, (_, k) => {
      const side = k - (count - 1) / 2 + (Math.random() - 0.5) * 0.8;
      return {
        id: nextId.current++,
        art: Math.floor(Math.random() * STICKERS.length),
        x,
        y,
        size: Math.round((mobile ? 64 : 100) + Math.random() * (mobile ? 30 : 60)),
        dx: side * (mobile ? 70 : 130),
        hop: 90 + Math.random() * 90,
        // far enough to clear the bottom of the screen from wherever it starts
        fall: rect.height - y + 220,
        rot: (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 80),
        t: 1.1 + Math.random() * 0.4,
        from: 0,
      };
    });
    setPops((p) => [...p, ...born].slice(-MAX_POPS));
    sfx.pop(0.9 + Math.random() * 0.4);
  };

  // A held sticker blows up into smaller copies of itself that fly out all ways.
  const onBurst = ({ cx, cy, size, art }) => {
    lastBurst.current = performance.now();
    sfx.burst();
    const rect = pin.current.getBoundingClientRect();
    const x = cx - rect.left;
    const y = cy - rect.top;
    const count = mobile ? 5 : 8;
    const spin = Math.random() * Math.PI * 2;
    const born = Array.from({ length: count }, (_, k) => {
      const a = spin + (k / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const reach = size * (0.9 + Math.random() * 0.7);
      return {
        id: nextId.current++,
        art,
        x,
        y,
        size: Math.round(size * (0.36 + Math.random() * 0.16)),
        dx: Math.cos(a) * reach * 1.6,
        // upward pieces fly high, downward ones barely hop
        hop: Math.max(30, -Math.sin(a) * reach + 60),
        fall: rect.height - y + 220,
        rot: (Math.cos(a) < 0 ? -1 : 1) * (60 + Math.random() * 90),
        t: 1.2 + Math.random() * 0.5,
        from: 0.6,
      };
    });
    setPops((p) => [...p, ...born].slice(-MAX_POPS));
  };
  const done = (id) => setPops((p) => p.filter((q) => q.id !== id));

  return (
    <div ref={pin} className="rr-rain" aria-hidden="true" onClick={onClick}>
      <DieCut id="rr-die-rain" />
      {drops.map((d, i) => (
        <Drop
          key={i}
          drop={d}
          progress={scrollYProgress}
          scale={scale}
          canDrag={fine && !reduce}
          reduce={reduce}
          pin={pin}
          onBurst={onBurst}
        />
      ))}
      {pops.map((p) => (
        <Pop key={p.id} pop={p} reduce={reduce} onDone={done} />
      ))}
      <p className="rr-rain-hint">
        <span className="rr-rain-hint-hover">Click anywhere · drag or hold a sticker</span>
        <span className="rr-rain-hint-touch">Tap anywhere · hold a sticker</span>
      </p>
    </div>
  );
}
