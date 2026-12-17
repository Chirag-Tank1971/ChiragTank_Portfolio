import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { roomStore } from '../../lib/roomStore';
import { sfx } from '../../lib/sfx';

/* --------------------------------------------------------------------------
   A small drawing pad in the hero. Whatever the visitor draws, the portrait's
   particles reform into it each time the pen lifts (Stage reads
   roomStore.drawing). Clearing or closing the pad brings the portrait back.
   -------------------------------------------------------------------------- */

const W = 560;
const H = 360;
let nextId = 1;

function publish(canvas) {
  // Hand the stage a copy, so later strokes do not change a shape mid-morph.
  const copy = document.createElement('canvas');
  copy.width = canvas.width;
  copy.height = canvas.height;
  copy.getContext('2d').drawImage(canvas, 0, 0);
  roomStore.set({ drawing: { id: nextId++, canvas: copy } });
}

function Pad({ onClose, sheet }) {
  const ref = useRef(null);
  const pen = useRef(null);
  const timer = useRef(0);
  const [empty, setEmpty] = useState(true);

  useEffect(() => {
    const t = timer;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t.current);
      window.removeEventListener('keydown', onKey);
      roomStore.set({ drawing: null });
    };
  }, [onClose]);

  const at = (e) => {
    const r = ref.current.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  };

  const down = (e) => {
    e.preventDefault();
    try {
      ref.current.setPointerCapture(e.pointerId);
    } catch {
      // Capture is a nicety (strokes that leave the pad); drawing works without it.
    }
    const ctx = ref.current.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 18;
    ctx.strokeStyle = '#1d1d1b';
    const [x, y] = at(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.1, y);
    ctx.stroke();
    pen.current = [x, y];
    clearTimeout(timer.current);
    if (empty) setEmpty(false);
  };

  const move = (e) => {
    if (!pen.current) return;
    const ctx = ref.current.getContext('2d');
    const [x, y] = at(e);
    const [px, py] = pen.current;
    // Midpoint smoothing keeps fast strokes round.
    ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo((px + x) / 2, (py + y) / 2);
    pen.current = [x, y];
  };

  const up = () => {
    if (!pen.current) return;
    pen.current = null;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      publish(ref.current);
      // a sparkly pop as the dots take the new shape
      sfx.pop(1.4);
    }, 250);
  };

  const clear = () => {
    ref.current.getContext('2d').clearRect(0, 0, W, H);
    clearTimeout(timer.current);
    setEmpty(true);
    roomStore.set({ drawing: null });
  };

  return (
    <motion.div
      className={sheet ? 'rr-pad is-sheet' : 'rr-pad'}
      initial={sheet ? { opacity: 0, y: 120 } : { opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={
        sheet
          ? { opacity: 0, y: 80, transition: { duration: 0.2 } }
          : { opacity: 0, y: 6, scale: 0.98, transition: { duration: 0.18 } }
      }
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
    >
      <div className="rr-pad-head">
        <span>Draw anything</span>
        <span className="rr-faint">the dots copy it</span>
      </div>
      <div className="rr-pad-sheet">
        <canvas
          ref={ref}
          width={W}
          height={H}
          className="rr-pad-canvas"
          aria-label="Drawing pad: whatever you draw, the particles beside it reform into"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        />
        {empty && <span className="rr-pad-ghost" lang="hi" aria-hidden="true">क</span>}
      </div>
      <div className="rr-pad-actions">
        <button type="button" className="rr-pill" onClick={clear} disabled={empty}>
          Clear
        </button>
        <button type="button" className="rr-pill" onClick={onClose}>
          Back to my photo
        </button>
      </div>
    </motion.div>
  );
}

const SMALL = '(max-width: 760px)';
const watchSmall = (cb) => {
  const mq = window.matchMedia(SMALL);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};

export default function DrawPad() {
  const [open, setOpen] = useState(false);
  // On phones the hero card sits below the portrait, so a pad opened inside it
  // lands off screen. There it becomes a sheet pinned to the bottom of the
  // screen instead, and the page rolls back up so the dots are in view above.
  const small = useSyncExternalStore(watchSmall, () => window.matchMedia(SMALL).matches, () => false);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && small) {
      if (window.__lenis) window.__lenis.scrollTo(0, { duration: 0.8 });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const pad = <AnimatePresence>{open && <Pad sheet={small} onClose={() => setOpen(false)} />}</AnimatePresence>;
  // The sheet renders at the page root: the hero card's backdrop blur would
  // otherwise pin a fixed element to the card instead of the screen.
  const root = small && typeof document !== 'undefined' ? document.querySelector('.rr') : null;

  return (
    <div className="rr-pad-wrap">
      <button type="button" className="rr-pad-open" aria-expanded={open} onClick={toggle}>
        <span aria-hidden="true">✎</span> {open ? 'Close the pad' : 'Draw for the dots'}
      </button>
      {root ? createPortal(pad, root) : pad}
    </div>
  );
}
