import { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { TaskFlowPipe, TradingBot, SwiftMartStore } from './StoryVisuals';

/* --------------------------------------------------------------------------
   A pinned scroll story for a case page. The section is several screens tall;
   its inner frame sticks while you scroll, and the scroll position picks the
   step (caption on the left) and how far into it you are (`t`, 0..1), which
   drives the drawing on the right. Steps come from lib/cases.js `story`.
   -------------------------------------------------------------------------- */

const ease = [0.22, 1, 0.36, 1];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, k) => a + (b - a) * k;

/* ---------------- Kursi: the 500-seat hall, seen from above ---------------- */
const ROWS = 20;
const COLS = 25;
const ME = { r: 5, c: 11 }; // F-12
const FRIENDS = [
  { r: 5, c: 12, tag: 'A', at: 0.3 },
  { r: 5, c: 13, tag: 'R', at: 0.6 },
];
const rowName = (r) => String.fromCharCode(65 + r);

// A stable pseudo-random number per seat, so the same seats are taken every time.
function rand(r, c) {
  let h = Math.imul(r + 1, 374761393) ^ Math.imul(c + 7, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function seatXY(r, c) {
  const k = c - (COLS - 1) / 2;
  const spread = 15 + r * 0.35;
  return [300 + k * spread, 84 + r * 15 + k * k * 0.11];
}

// Every seat's position, worked out once.
const SEATS = [];
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const [x, y] = seatXY(r, c);
    SEATS.push({ r, c, x, y, key: `${r}-${c}`, roll: rand(r, c) });
  }
}
const [MX, MY] = seatXY(ME.r, ME.c);

function seatState(s, step, t) {
  const isMe = s.r === ME.r && s.c === ME.c;
  const friend = FRIENDS.find((f) => f.r === s.r && f.c === s.c);
  // Step 0 fills the hall row by row, from the screen back.
  if (step === 0 && s.r > t * ROWS * 1.15) return 'hidden';
  if (isMe && step >= 1) return 'me';
  if (friend && (step > 4 || (step === 4 && t > friend.at))) return 'friend';
  if (!isMe && !friend && step >= 2) {
    const share = step === 2 ? t : 1;
    if (s.roll < 0.26 * share) return 'taken';
  }
  return 'free';
}

function Cursor({ x, y, label, lost }) {
  return (
    <g transform={`translate(${x} ${y})`} className={`rr-hall-cursor ${lost ? 'is-lost' : ''}`}>
      <path d="M0 0 L0 16 L4.5 12 L8 19 L10.5 18 L7 11 L12.5 11 Z" />
      <text x="14" y="26">{label}</text>
    </g>
  );
}

function KursiHall({ step, t }) {
  const taken = step >= 2 ? SEATS.filter((s) => seatState(s, step, t) === 'taken').length : 0;
  const sight = step === 1 ? clamp01(t * 2.5) : step > 1 ? 1 : 0;
  // Step 3: two cursors race to F-12; the second one loses.
  const race = step === 3 ? clamp01(t / 0.55) : 0;
  const settled = step === 3 && t > 0.6;
  const ticket = step === 5 ? 1 - Math.pow(1 - clamp01(t * 1.6), 3) : 0;
  const ME_LABEL = `${rowName(ME.r)}-${ME.c + 1}`;

  return (
    <svg className="rr-hall" viewBox="0 0 600 440" aria-hidden="true">
      {/* the screen */}
      <path className="rr-hall-screen" d="M150 40 Q300 22 450 40" />
      <text className="rr-hall-cap" x="300" y="20" textAnchor="middle">SCREEN</text>

      {/* the sightline from your seat to the screen */}
      {sight > 0 && (
        <polygon
          className="rr-hall-sight"
          style={{ opacity: (step > 1 ? 0.22 : 0.55) * sight }}
          points={`${MX + 5.5},${MY + 4} ${lerp(MX, 150, sight)},${lerp(MY, 40, sight)} ${lerp(MX, 450, sight)},${lerp(MY, 40, sight)}`}
        />
      )}

      {SEATS.map((s) => {
        const st = seatState(s, step, t);
        return (
          <rect
            key={s.key}
            className={`rr-hall-seat is-${st}`}
            x={s.x}
            y={s.y}
            width="11"
            height="9"
            rx="2.5"
          />
        );
      })}

      {/* friends' initials */}
      {FRIENDS.map((f) => {
        const on = step > 4 || (step === 4 && t > f.at);
        if (!on) return null;
        const [x, y] = seatXY(f.r, f.c);
        return (
          <text key={f.tag} className="rr-hall-tag" x={x + 5.5} y={y + 7.4} textAnchor="middle">
            {f.tag}
          </text>
        );
      })}

      {/* your seat's label (and the lock once it is held) */}
      {step >= 1 && (
        <g transform={`translate(${MX + 5.5} ${MY - 8})`}>
          {settled || step > 3 ? (
            <>
              <rect className="rr-hall-pin" x="-36" y="-17" width="72" height="15" rx="7.5" />
              <text className="rr-hall-pin-text" x="0" y="-6.5" textAnchor="middle">
                {ME_LABEL} · {step === 5 ? 'yours' : 'held'}
              </text>
            </>
          ) : (
            <>
              <rect className="rr-hall-pin" x="-22" y="-17" width="44" height="15" rx="7.5" />
              <text className="rr-hall-pin-text" x="0" y="-6.5" textAnchor="middle">
                {ME_LABEL}
              </text>
            </>
          )}
        </g>
      )}

      {step === 1 && sight > 0.6 && (
        <text className="rr-hall-cap rr-hall-accent" x="300" y="58" textAnchor="middle">
          the view from {ME_LABEL}
        </text>
      )}

      {step === 2 && (
        <text className="rr-hall-cap" x="300" y="420" textAnchor="middle">
          {taken} seats taken · pushed live over SSE
        </text>
      )}

      {step === 3 && (
        <>
          <Cursor x={lerp(40, MX + 2, race)} y={lerp(380, MY + 4, race)} label="you" />
          <Cursor
            x={settled ? lerp(MX + 2, 520, clamp01((t - 0.6) / 0.4)) : lerp(560, MX + 8, race)}
            y={settled ? lerp(MY + 4, 380, clamp01((t - 0.6) / 0.4)) : lerp(380, MY + 6, race)}
            label={settled ? 'taken ✕' : 'someone else'}
            lost={settled}
          />
          {settled && (
            <text className="rr-hall-cap rr-hall-accent" x="300" y="420" textAnchor="middle">
              one winner · held while you pay
            </text>
          )}
        </>
      )}

      {step === 4 && (
        <g transform="translate(300 412)">
          <rect className="rr-hall-link" x="-130" y="-14" width="260" height="26" rx="13" />
          <text className="rr-hall-cap" x="0" y="3.5" textAnchor="middle">
            kursi · group link shared with 2 friends
          </text>
        </g>
      )}

      {/* the ticket slides up at the end */}
      {step === 5 && (
        <g className="rr-hall-ticket" transform={`translate(300 ${lerp(520, 330, ticket)}) rotate(${lerp(8, -3, ticket)})`}>
          <rect x="-150" y="-52" width="300" height="104" rx="10" />
          <line x1="78" y1="-44" x2="78" y2="44" />
          <text className="rr-hall-ticket-k" x="-132" y="-26">KURSI · ADMIT THREE</text>
          <text className="rr-hall-ticket-big" x="-132" y="6">F-12 · F-13 · F-14</text>
          <text className="rr-hall-ticket-k" x="-132" y="32">payment simulated</text>
          <text className="rr-hall-ticket-big rr-hall-accent" x="114" y="10" textAnchor="middle">✓</text>
        </g>
      )}
    </svg>
  );
}

const VISUALS = {
  kursi: KursiHall,
  taskflow: TaskFlowPipe,
  'binance-bot': TradingBot,
  swiftmart: SwiftMartStore,
};

export default function CaseStory({ slug, steps }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ step: 0, t: 0 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const n = steps.length;

  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    const total = clamp01(p) * n;
    const step = Math.min(n - 1, Math.floor(total));
    const t = Math.round(clamp01(total - step) * 50) / 50;
    setPos((prev) => (prev.step === step && prev.t === t ? prev : { step, t }));
  });

  const goTo = (k) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const range = el.offsetHeight - window.innerHeight;
    const y = top + range * ((k + 0.4) / n);
    if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.1 });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  };

  const Visual = VISUALS[slug];
  if (!Visual) return null;
  const s = steps[pos.step];

  return (
    <section
      ref={ref}
      className="rr-story"
      style={{ height: `${n * 75 + 60}vh` }}
      data-room
      data-scene="scatter"
      data-tone="red"
      data-zone="Walkthrough"
      data-section="story"
    >
      <div className="rr-story-pin">
        <div className="rr-wrap rr-story-grid">
          <div className="rr-story-copy">
            <p className="rr-kicker">
              Walkthrough — {String(pos.step + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
            </p>
            <div className="rr-story-caption" aria-hidden="true">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={pos.step}
                  initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -12, filter: 'blur(6px)', transition: { duration: 0.2 } }}
                  transition={{ duration: 0.45, ease }}
                >
                  <h2 className="rr-h2 rr-story-title">{s.title}</h2>
                  <p className="rr-body">{s.text}</p>
                </motion.div>
              </AnimatePresence>
            </div>
            {/* Screen readers get every step at once. */}
            <ol className="rr-sr">
              {steps.map((st) => (
                <li key={st.rail}>
                  {st.title} {st.text}
                </li>
              ))}
            </ol>
            <nav className="rr-story-rail" aria-label="Walkthrough steps">
              {steps.map((st, k) => (
                <button
                  key={st.rail}
                  type="button"
                  className={k === pos.step ? 'is-on' : k < pos.step ? 'is-past' : ''}
                  onClick={() => goTo(k)}
                  aria-current={k === pos.step ? 'step' : undefined}
                >
                  <span>{String(k + 1).padStart(2, '0')}</span>
                  {st.rail}
                </button>
              ))}
            </nav>
          </div>
          <div className="rr-story-visual">
            <Visual step={pos.step} t={pos.t} />
          </div>
        </div>
      </div>
    </section>
  );
}
