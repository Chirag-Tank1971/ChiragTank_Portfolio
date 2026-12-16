import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { INK, WHITE, RED, BLUE, SUN, GREEN } from '../../lib/palette';
import { sfx } from '../../lib/sfx';

/* --------------------------------------------------------------------------
   "Chirag Tank" where each letter peels into a sticker on hover (tap on
   phones): small flat drawings of things from the work, in the site's inks,
   each with a one-line caption. The stickers are drawn in SVG with a white
   die-cut edge (the #rr-die filter below).
   -------------------------------------------------------------------------- */

const Record = () => (
  <>
    <rect x="22" y="10" width="56" height="78" rx="4" fill={WHITE} stroke={INK} strokeWidth="3" />
    <rect x="30" y="20" width="26" height="6" fill={INK} />
    <circle cx="64" cy="24" r="7" fill="none" stroke={BLUE} strokeWidth="3" />
    {[38, 48, 58, 68].map((y) => (
      <rect key={y} x="30" y={y} width={y === 58 ? 26 : 40} height="3.5" fill={INK} opacity="0.75" />
    ))}
    <rect x="26" y="34" width="48" height="11" fill="none" stroke={RED} strokeWidth="3" />
    <rect x="26" y="54" width="34" height="11" fill="none" stroke={RED} strokeWidth="3" />
  </>
);

const Seat = () => (
  <>
    <rect x="22" y="10" width="56" height="50" rx="12" fill={RED} />
    <rect x="18" y="54" width="64" height="20" rx="8" fill={RED} stroke={INK} strokeWidth="3" />
    <rect x="12" y="40" width="10" height="36" rx="4" fill={INK} />
    <rect x="78" y="40" width="10" height="36" rx="4" fill={INK} />
    <rect x="26" y="74" width="6" height="16" fill={INK} />
    <rect x="68" y="74" width="6" height="16" fill={INK} />
    <text x="50" y="42" textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontWeight="700" fontSize="16" fill={WHITE}>
      F-12
    </text>
  </>
);

const Lock = () => (
  <>
    <path d="M32 46 V32 a18 18 0 0 1 36 0 V46" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
    <rect x="20" y="42" width="60" height="48" rx="8" fill={SUN} stroke={INK} strokeWidth="3" />
    <circle cx="50" cy="61" r="7" fill={INK} />
    <rect x="47" y="63" width="6" height="15" rx="2" fill={INK} />
  </>
);

const Candles = () => (
  <>
    <rect x="10" y="12" width="80" height="76" rx="8" fill={WHITE} stroke={INK} strokeWidth="3" />
    {[
      [24, 50, 22, GREEN],
      [38, 40, 18, RED],
      [52, 30, 24, GREEN],
      [66, 22, 20, GREEN],
    ].map(([x, y, hgt, c]) => (
      <g key={x}>
        <rect x={x + 4} y={y - 8} width="2.5" height={hgt + 16} fill={INK} />
        <rect x={x} y={y} width="10.5" height={hgt} fill={c} />
      </g>
    ))}
    <path d="M18 78 L40 64 L56 70 L84 40" fill="none" stroke={BLUE} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

const Cart = () => (
  <>
    <rect x="44" y="14" width="26" height="26" rx="4" fill={SUN} stroke={INK} strokeWidth="3" />
    <path d="M8 24 H22 L32 70 H80 L88 36 H26" fill={BLUE} fillOpacity="0.18" stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
    <circle cx="38" cy="84" r="7" fill={INK} />
    <circle cx="74" cy="84" r="7" fill={INK} />
  </>
);

const Database = () => (
  <>
    <path d="M20 22 V78 a30 10 0 0 0 60 0 V22" fill={GREEN} stroke={INK} strokeWidth="3" />
    <path d="M20 41 a30 10 0 0 0 60 0 M20 60 a30 10 0 0 0 60 0" fill="none" stroke={WHITE} strokeWidth="3" />
    <ellipse cx="50" cy="22" rx="30" ry="10" fill="#7fd6ad" stroke={INK} strokeWidth="3" />
  </>
);

const Ka = () => (
  <>
    <circle cx="50" cy="50" r="40" fill={RED} />
    <circle cx="50" cy="50" r="33" fill="none" stroke={WHITE} strokeWidth="2.5" strokeDasharray="5 4" />
    <text x="50" y="66" textAnchor="middle" fontFamily="'Noto Serif Devanagari', serif" fontWeight="700" fontSize="44" fill={WHITE}>
      क
    </text>
  </>
);

const Chip = () => (
  <>
    {[30, 43, 56, 69].map((p) => (
      <g key={p} fill={INK}>
        <rect x={p - 2} y="6" width="5" height="12" rx="1" />
        <rect x={p - 2} y="82" width="5" height="12" rx="1" />
        <rect x="6" y={p - 2} width="12" height="5" rx="1" />
        <rect x="82" y={p - 2} width="12" height="5" rx="1" />
      </g>
    ))}
    <rect x="16" y="16" width="68" height="68" rx="8" fill={INK} />
    <rect x="28" y="28" width="44" height="44" rx="4" fill={BLUE} />
    <text x="50" y="56" textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontWeight="700" fontSize="14" fill={WHITE}>
      GPU
    </text>
  </>
);

const Route = () => (
  <>
    <rect x="10" y="10" width="80" height="80" rx="14" fill={SUN} stroke={INK} strokeWidth="3" />
    <path d="M22 50 H46 M46 50 L70 30 M46 50 L70 70" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M62 24 L74 27 L70 38 M62 76 L74 73 L70 62" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="22" cy="50" r="6" fill={RED} />
  </>
);

const Cap = () => (
  <>
    <path d="M50 18 L92 38 L50 58 L8 38 Z" fill={INK} />
    <path d="M26 48 V68 c0 8 48 8 48 0 V48 L50 60 Z" fill={INK} />
    <path d="M84 42 V66" stroke={SUN} strokeWidth="3.5" />
    <circle cx="84" cy="70" r="5" fill={SUN} />
  </>
);

// One sticker and caption per letter of "Chirag Tank" (the space is skipped).
export const STICKERS = [
  [Record, 'OCR · Hindi, Urdu, Kaithi'],
  [Seat, 'F-12 held for you'],
  [Lock, 'never sold twice'],
  [Candles, 'paper trades only'],
  [Cart, 'cart: 1 item'],
  [Database, 'cache hit'],
  [Ka, 'reads Devanagari'],
  [Chip, 'runs on NVIDIA GPUs'],
  [Route, 'routed by Gemini'],
  [Cap, 'MCA, 2026'],
];
// A fixed tilt per sticker, so they look slapped on rather than aligned.
export const TILT = [-9, 7, -4, 10, -7, 5, -11, 8, -5, 9];
const HOLD_MS = 1700;
const NAME = 'Chirag Tank';
// Each character with its sticker index (-1 for the space).
const LETTERS = NAME.split('').reduce((acc, ch) => {
  const used = acc.filter((l) => l.idx >= 0).length;
  acc.push({ ch, idx: ch === ' ' ? -1 : used });
  return acc;
}, []);

/* The die-cut edge: the drawing's outline, grown and filled white. */
export function DieCut({ id }) {
  return (
    <svg className="rr-stk-defs" width="0" height="0" focusable="false" aria-hidden="true">
      <filter id={id} x="-25%" y="-25%" width="150%" height="150%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="5" result="grown" />
        <feFlood floodColor={WHITE} />
        <feComposite in2="grown" operator="in" result="edge" />
        <feMerge>
          <feMergeNode in="edge" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </svg>
  );
}

/* --------------------------------------------------------------------------
   The preloader's sticker sheet: one sticker is slapped on for every 10% of
   loading, scattered around the counter, so the sheet is full at 100.
   -------------------------------------------------------------------------- */
// [left %, top %] for each sticker, kept clear of the counter in the middle.
const SPOTS = [
  [13, 20], [33, 11], [67, 13], [87, 24], [85, 60],
  [88, 85], [63, 87], [36, 88], [12, 81], [15, 50],
];

export function StickerSheet({ progress }) {
  const reduce = useReducedMotion();
  const shown = Math.min(STICKERS.length, Math.floor(progress / 10));
  return (
    <div className="rr-pre-sheet" aria-hidden="true">
      <DieCut id="rr-die-pre" />
      {STICKERS.slice(0, shown).map(([Art], i) => (
        <motion.span
          key={i}
          className="rr-pre-stk"
          style={{ left: `${SPOTS[i][0]}%`, top: `${SPOTS[i][1]}%` }}
          initial={reduce ? { opacity: 0, rotate: TILT[i] } : { opacity: 0, scale: 1.7, rotate: TILT[i] * 2.5 }}
          animate={{ opacity: 1, scale: 1, rotate: TILT[i] }}
          transition={reduce ? { duration: 0.2 } : { type: 'spring', stiffness: 600, damping: 20, mass: 0.6 }}
        >
          <svg viewBox="0 0 100 100">
            <g filter="url(#rr-die-pre)">
              <Art />
            </g>
          </svg>
        </motion.span>
      ))}
    </div>
  );
}

export default function StickerName() {
  const reduce = useReducedMotion();
  const [on, setOn] = useState({});
  // Only the newest sticker speaks: a sweep across the name would otherwise stack ten captions.
  const [last, setLast] = useState(-1);
  const timers = useRef({});

  useEffect(() => {
    const t = timers.current;
    return () => Object.values(t).forEach(clearTimeout);
  }, []);

  const peel = (k) => {
    if (!on[k]) sfx.peel();
    clearTimeout(timers.current[k]);
    setLast(k);
    setOn((s) => (s[k] ? s : { ...s, [k]: true }));
    timers.current[k] = setTimeout(() => {
      setOn((s) => {
        const next = { ...s };
        delete next[k];
        return next;
      });
    }, HOLD_MS);
  };

  return (
    <span className="rr-stk-name">
      <span className="rr-sr">{NAME}</span>
      <span aria-hidden="true">
        {LETTERS.map(({ ch, idx }, i) => {
          if (idx < 0) return ' ';
          const [Art, caption] = STICKERS[idx];
          const tilt = TILT[idx];
          return (
            <span
              key={i}
              className="rr-stk-l"
              onPointerEnter={(e) => e.pointerType === 'mouse' && peel(idx)}
              onPointerDown={() => peel(idx)}
            >
              <span className={`rr-stk-ch ${on[idx] ? 'is-off' : ''}`}>{ch}</span>
              <AnimatePresence>
                {on[idx] && (
                  <motion.span
                    className={`rr-stk ${last === idx ? 'is-last' : ''}`}
                    initial={reduce ? { opacity: 0, rotate: tilt } : { opacity: 0, scale: 0.3, rotate: tilt - 25, y: '0.15em' }}
                    animate={{ opacity: 1, scale: 1, rotate: tilt, y: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.7, rotate: tilt + 18, y: '-0.2em' }}
                    transition={reduce ? { duration: 0.15 } : { type: 'spring', stiffness: 520, damping: 22, mass: 0.7 }}
                  >
                    <svg viewBox="0 0 100 100">
                      <g filter="url(#rr-die)">
                        <Art />
                      </g>
                    </svg>
                    <span className={`rr-stk-cap ${last === idx ? 'is-on' : ''}`}>{caption}</span>
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
          );
        })}
        <DieCut id="rr-die" />
      </span>
    </span>
  );
}
