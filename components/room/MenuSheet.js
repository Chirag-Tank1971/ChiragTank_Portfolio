import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { INK, WHITE, RED, BLUE, SUN, GREEN } from '../../lib/palette';
import { EMAIL, SOCIALS } from '../../lib/content';
import { STICKERS, DieCut } from './StickerName';
import { sfx } from '../../lib/sfx';

/* --------------------------------------------------------------------------
   The menu on phones and tablets: a sheet of die-cut stickers, one per
   section, slapped down one after another. The current section wears a
   "you are here" stamp. The page stops scrolling while it is open.
   -------------------------------------------------------------------------- */

// Sticker inks, cycled down the list: [paper, type]. The desktop nav's links
// turn into the same stickers on hover (chrome.js).
export const INKS = [
  [RED, INK],
  [BLUE, WHITE],
  [SUN, INK],
  [GREEN, INK],
];
export const TILTS = [-3, 2.5, -1.5, 3, -2.5, 1.5, -3.5];
// Zigzag: how far in each sticker sits, as a share of the free width.
const SHIFT = [0, 0.55, 0.2, 0.75, 0.1, 0.6, 0.3];

// Art stickers scattered round the edges: [art index, css position, size, tilt].
const DECOR = [
  [0, { right: '-18px', top: '96px' }, 92, 12],
  [7, { left: '-34px', bottom: '170px' }, 72, -10],
  [4, { right: '14px', bottom: '138px' }, 64, 8],
];

export default function MenuSheet({ open, items, active, onGo, onClose, onOpenResume }) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return undefined;
    const lenis = window.__lenis;
    lenis?.stop();
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      lenis?.start();
      document.documentElement.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="sheet"
          id="rr-menu"
          className="rr-msheet"
          initial={reduce ? { opacity: 0 } : { clipPath: 'circle(0% at calc(100% - 52px) 38px)' }}
          animate={reduce ? { opacity: 1 } : { clipPath: 'circle(150% at calc(100% - 52px) 38px)' }}
          exit={
            reduce
              ? { opacity: 0 }
              : { clipPath: 'circle(0% at calc(100% - 52px) 38px)', transition: { duration: 0.4, ease: [0.7, 0, 0.84, 0] } }
          }
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
            <DieCut id="rr-die-menu" />
          </svg>

          {DECOR.map(([k, pos, size, tilt], n) => {
            const [Art] = STICKERS[k];
            return (
              <motion.svg
                key={k}
                className="rr-msheet-art"
                viewBox="0 0 100 100"
                width={size}
                height={size}
                style={pos}
                aria-hidden="true"
                initial={reduce ? false : { scale: 0, rotate: tilt * 3 }}
                animate={{ scale: 1, rotate: tilt }}
                transition={{ type: 'spring', stiffness: 320, damping: 14, delay: 0.42 + n * 0.08 }}
              >
                <g filter="url(#rr-die-menu)">
                  <Art />
                </g>
              </motion.svg>
            );
          })}

          <nav className="rr-msheet-list" aria-label="Sections">
            {items.map(([id, label, href], i) => {
              const [paper, type] = INKS[i % INKS.length];
              const tilt = TILTS[i % TILTS.length];
              const here = active === id;
              return (
                <motion.a
                  key={id}
                  href={href}
                  onClick={(e) => onGo(e, id)}
                  className={`rr-msticker ${here ? 'is-here' : ''}`}
                  aria-current={here ? 'true' : undefined}
                  style={{ '--paper': paper, '--type': type, '--shift': SHIFT[i % SHIFT.length] }}
                  initial={reduce ? false : { opacity: 0, scale: 1.5, rotate: tilt * 4, y: -18 }}
                  animate={{ opacity: 1, scale: 1, rotate: tilt, y: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 20, delay: 0.12 + i * 0.05 }}
                  whileTap={{ scale: 0.93, rotate: 0 }}
                >
                  <span className="rr-msticker-num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="rr-msticker-label">{label}</span>
                  {here && <span className="rr-msticker-here">you are here</span>}
                </motion.a>
              );
            })}
          </nav>

          <motion.div
            className="rr-msheet-foot"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: 0.5 }}
          >
            <button
              type="button"
              className="rr-msheet-resume"
              onClick={() => {
                sfx.peel();
                onClose();
                onOpenResume();
              }}
            >
              View résumé ↗
            </button>
            <a className="rr-msheet-mail" href={`mailto:${EMAIL}`}>
              {EMAIL}
            </a>
            <div className="rr-msheet-socials">
              {SOCIALS.map((s) => (
                <a key={s.name} href={s.url} target="_blank" rel="noreferrer">
                  {s.name}
                </a>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
