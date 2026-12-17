import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { sfx } from '../../lib/sfx';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from 'framer-motion';

/* --------------------------------------------------------------------------
   Journey as a desk of index cards. Scrolling brings the current chapter's
   card to the top of the pile; with a mouse, any card can be dragged and
   thrown around the screen (it tilts with its speed and bounces off the
   edges). Clicking the top card flips it to the details; clicking a card
   underneath scrolls to its chapter. Touch screens tap to flip only, so the
   cards never trap the page scroll.
   -------------------------------------------------------------------------- */

// Where each card rests in the pile when it is not the current one.
const REST = [
  { x: -12, y: 10, r: -2.5 },
  { x: 14, y: -6, r: 2 },
  { x: -6, y: -12, r: -1.2 },
  { x: 10, y: 12, r: 3 },
  { x: -14, y: -2, r: -3.5 },
];
const TOP = { x: 0, y: 0, r: -1.2 };
const SPRING = { type: 'spring', stiffness: 240, damping: 26 };

const finePointer = (cb) => {
  const mq = window.matchMedia('(pointer: fine)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};
const useFinePointer = () =>
  useSyncExternalStore(
    finePointer,
    () => window.matchMedia('(pointer: fine)').matches,
    () => false
  );

function Card({ m, idx, total, active, z, bounds, canDrag, reduce, onPick, onTop }) {
  const rest = REST[idx % REST.length];
  const start = active ? TOP : rest;
  const x = useMotionValue(start.x);
  const y = useMotionValue(start.y);
  const base = useMotionValue(start.r);
  // Lean into the throw: horizontal speed becomes a tilt that settles back.
  const tilt = useSpring(useTransform(useVelocity(x), [-1600, 0, 1600], [-16, 0, 16], { clamp: true }), {
    stiffness: 320,
    damping: 30,
  });
  const rotate = useTransform(() => base.get() + (reduce ? 0 : tilt.get()));
  // 0..1 while a card is being dealt to the top: it rises off the desk.
  const lift = useMotionValue(0);
  const scale = useTransform(lift, [0, 1], [1, 1.06]);
  const liftY = useTransform(lift, [0, 1], [0, -26]);
  const thrown = useRef(false);
  const downAt = useRef([0, 0]);
  const [flipped, setFlipped] = useState(false);

  // Becoming current: come back to the top of the pile. Leaving: return to
  // the pile, unless it was thrown somewhere, in which case it stays there.
  const was = useRef(active);
  useEffect(() => {
    const changed = was.current !== active;
    was.current = active;
    if (active) thrown.current = false;
    if (thrown.current) return undefined;
    const to = active ? TOP : rest;
    if (reduce || !changed) {
      x.set(to.x);
      y.set(to.y);
      base.set(to.r);
      lift.set(0);
      return undefined;
    }
    // A change of chapter is dealt, so it reads at a glance: the new card is
    // pulled up out of the pile and slapped down on top; the old one tips
    // back into the stack.
    const runs = active
      ? [
          animate(lift, [0, 1, 0], { duration: 0.62, times: [0, 0.4, 1], ease: ['easeOut', 'easeIn'] }),
          animate(x, [x.get(), rest.x * 4, to.x], { duration: 0.62, times: [0, 0.4, 1], ease: 'easeInOut' }),
          animate(y, to.y, SPRING),
          animate(base, [base.get(), rest.r * 3, to.r], { duration: 0.62, times: [0, 0.4, 1] }),
        ]
      : [
          animate(x, to.x, SPRING),
          animate(y, [y.get(), 18, to.y], { duration: 0.5, times: [0, 0.35, 1] }),
          animate(base, to.r, SPRING),
        ];
    return () => runs.forEach((r) => r.stop());
  }, [active, rest, reduce, x, y, base, lift]);

  const points = m.points.length ? m.points : m.summary.replace(/\.$/, '').split(/, | and /);

  return (
    <motion.article
      className={`rr-jcard ${active ? 'is-top' : ''}`}
      style={{ x, y, top: liftY, rotate, scale, zIndex: z }}
      drag={canDrag}
      dragConstraints={bounds}
      dragElastic={0.16}
      dragTransition={{ power: 0.45, timeConstant: 280, bounceStiffness: 340, bounceDamping: 14 }}
      whileDrag={reduce ? undefined : { scale: 1.04 }}
      onDragStart={() => {
        thrown.current = true;
        onTop(idx);
      }}
      onPointerDown={(e) => {
        downAt.current = [e.clientX, e.clientY];
      }}
      onClick={(e) => {
        // A click that ends a drag is not a click.
        const [sx, sy] = downAt.current;
        if (Math.hypot(e.clientX - sx, e.clientY - sy) > 6) return;
        onTop(idx);
        sfx.flip();
        if (active) setFlipped((f) => !f);
        else onPick(idx);
      }}
      data-cursor={canDrag ? (active ? 'Flip · drag' : 'Drag') : undefined}
      aria-label={`${m.period}, ${m.role}, ${m.org}`}
    >
      <motion.div
        className="rr-jcard-inner"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 200, damping: 22 }}
      >
        <div className="rr-jcard-face rr-jcard-front" aria-hidden={flipped}>
          <div className="rr-jcard-head">
            <span className="rr-jcard-period">{m.period}</span>
            <span className="rr-jcard-no">
              {String(idx + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
            </span>
          </div>
          <p className="rr-mono rr-role">{m.role}</p>
          <h3 className="rr-h3">{m.org}</h3>
          <p className="rr-mono rr-faint">{m.place}</p>
          <p className="rr-body rr-summary">{m.summary}</p>
          <span className="rr-jcard-turn">{m.points.length ? 'What I did' : 'What I studied'} ↻</span>
        </div>
        <div className="rr-jcard-face rr-jcard-back" aria-hidden={!flipped}>
          <div className="rr-jcard-head">
            <span className="rr-mono">{m.points.length ? 'What I did' : 'What I studied'}</span>
            <span className="rr-jcard-no">{m.org}</span>
          </div>
          <ul className="rr-points">
            {points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <span className="rr-jcard-turn">Back ↻</span>
        </div>
      </motion.div>
    </motion.article>
  );
}

export default function JourneyDesk({ items, current, bounds, onPick }) {
  const reduce = useReducedMotion();
  const canDrag = useFinePointer() && !reduce;
  // Stacking order: the last card touched (or scrolled to) is on top.
  const raise = (o, k) => (o[o.length - 1] === k ? o : [...o.filter((n) => n !== k), k]);
  const [order, setOrder] = useState(() => raise(items.map((_, k) => k), current));
  const onTop = (k) => setOrder((o) => raise(o, k));
  // Scrolling to a chapter puts its card on top.
  const [seen, setSeen] = useState(current);
  if (seen !== current) {
    setSeen(current);
    setOrder((o) => raise(o, current));
  }

  return (
    <div className="rr-desk">
      {items.map((m, k) => (
        <Card
          key={m.period}
          m={m}
          idx={k}
          total={items.length}
          active={k === current}
          z={order.indexOf(k) + 1}
          bounds={bounds}
          canDrag={canDrag}
          reduce={reduce}
          onPick={onPick}
          onTop={onTop}
        />
      ))}
      <p className="rr-desk-hint" aria-hidden="true">
        {canDrag ? 'Drag or throw the cards · click the top one to flip it' : 'Tap the card to flip it'}
      </p>
    </div>
  );
}
