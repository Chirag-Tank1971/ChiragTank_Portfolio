import { RED, BLUE, GREEN, SUN } from '../../lib/palette';

/* --------------------------------------------------------------------------
   Drawings for the case-page scroll stories (CaseStory.js), one per project.
   Each takes the story `step` and how far into it you are (`t`, 0..1), and
   draws a 600 × 440 SVG. Kursi's hall lives in CaseStory.js.
   -------------------------------------------------------------------------- */

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, k) => a + (b - a) * k;
const eo = (v) => 1 - Math.pow(1 - clamp01(v), 3);
const rand = (i, s = 1) => {
  let h = Math.imul(i + 11, 374761393) ^ Math.imul(s + 3, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const mid = (b) => [b.x + b.w / 2, b.y + b.h / 2];

function Box({ b, label, sub, on = true, hot = false }) {
  return (
    <g className="rr-sv-fade" style={{ opacity: on ? 1 : 0.3 }}>
      <rect className={`rr-sv-box${hot ? ' is-hot' : ''}`} x={b.x} y={b.y} width={b.w} height={b.h} rx="10" />
      <text className="rr-sv-t" x={b.x + 12} y={b.y + 24}>
        {label}
      </text>
      {sub && (
        <text className="rr-sv-m" x={b.x + 12} y={b.y + 41}>
          {sub}
        </text>
      )}
    </g>
  );
}

// A line that draws itself as `p` goes 0 → 1.
function Wire({ d, p = 1, hot = false, dashed = false }) {
  return (
    <path
      className={`rr-sv-wire${hot ? ' is-hot' : ''}${dashed ? ' is-dashed' : ''}`}
      d={d}
      pathLength={dashed ? undefined : 1}
      style={dashed ? undefined : { strokeDasharray: 1, strokeDashoffset: 1 - clamp01(p) }}
    />
  );
}

function Dot({ x, y, r = 5 }) {
  return <circle className="rr-sv-dot" cx={x} cy={y} r={r} />;
}

function Cap({ x = 300, y = 428, children, accent }) {
  return (
    <text className={`rr-hall-cap${accent ? ' rr-hall-accent' : ''}`} x={x} y={y} textAnchor="middle">
      {children}
    </text>
  );
}

/* ============================== TaskFlow ============================== */
const TF = {
  api: { x: 24, y: 176, w: 140, h: 84 },
  cls: { x: 232, y: 176, w: 146, h: 84 },
  cache: { x: 232, y: 34, w: 146, h: 84 },
  gem: { x: 446, y: 34, w: 130, h: 84 },
  route: { x: 446, y: 176, w: 130, h: 84 },
  csv: { x: 24, y: 318, w: 140, h: 70 },
};
const TYPES = [RED, BLUE, GREEN];
const TASKS = [0, 1, 2, 0]; // each task's type, found by classification
const LOOKUPS = [0, 1, 1, 0, 1, 1]; // 1 = cache hit, 0 = miss → Gemini
const SPEEDS = [1.6, 1.25, 1.9, 1.4];

function Token({ x, y, color }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect className="rr-sv-token" x="-14" y="-9" width="28" height="18" rx="4" />
      <circle cx="-6" cy="0" r="4" fill={color || 'rgba(29,29,27,0.25)'} />
      <rect className="rr-sv-ink" x="1" y="-1.5" width="9" height="3" rx="1.5" />
    </g>
  );
}

const slotIn = (b, i) => [b.x + 24 + i * 32, b.y + b.h - 18];
function laneSlot(i) {
  const type = TASKS[i];
  const below = TASKS.slice(0, i).filter((k) => k === type).length;
  return [452 + type * 42 + 18, 404 - below * 22];
}

export function TaskFlowPipe({ step, t }) {
  const on = {
    api: step === 0 || step === 4,
    cls: step >= 1 && step <= 3,
    cache: step === 1 || step === 2,
    gem: step === 1 || step === 2,
    route: step === 3,
    csv: step === 4,
  };
  const dim = step === 5;

  // Where each task token is.
  const tokens = TASKS.map((type, i) => {
    let x, y;
    let color = null;
    if (step === 0) {
      const p = eo(t * 1.8 - i * 0.25);
      const [ex, ey] = slotIn(TF.api, i);
      x = lerp(-30, ex, p);
      y = lerp(ey - 40, ey, p);
    } else if (step === 1) {
      const p = eo(t * 1.7 - i * 0.22);
      const [ax, ay] = slotIn(TF.api, i);
      const [cx, cy] = slotIn(TF.cls, i);
      x = lerp(ax, cx, p);
      y = ay + Math.sin(p * Math.PI) * -26;
      y = lerp(y, cy, p);
      if (p > 0.98) color = TYPES[type];
    } else if (step === 2) {
      [x, y] = slotIn(TF.cls, i);
      color = TYPES[type];
    } else if (step === 3) {
      const p = clamp01(t * 1.6 - i * 0.2);
      const [cx, cy] = slotIn(TF.cls, i);
      const [rx, ry] = mid(TF.route);
      const [lx, ly] = laneSlot(i);
      if (p < 0.5) {
        x = lerp(cx, rx, eo(p * 2));
        y = lerp(cy, ry + 22, eo(p * 2));
      } else {
        x = lerp(rx, lx, eo((p - 0.5) * 2));
        y = lerp(ry + 22, ly, eo((p - 0.5) * 2));
      }
      color = TYPES[type];
    } else {
      [x, y] = laneSlot(i);
      color = TYPES[type];
    }
    return { x, y, color, key: i };
  });

  // Step 2: six cache lookups, one after another.
  const done = step === 2 ? Math.min(6, Math.floor(t * 7)) : step > 2 ? 6 : 0;
  const f = step === 2 ? t * 7 - Math.floor(t * 7) : 0;
  const cur = done < 6 && step === 2 ? LOOKUPS[done] : null;
  const hits = LOOKUPS.slice(0, done).filter(Boolean).length;
  const calls = done - hits;
  const cly = mid(TF.cls)[1];
  const [cax] = mid(TF.cache);

  // Step 1: the classify call goes up through the cache to Gemini and back.
  const ask = step === 1 ? clamp01((t - 0.1) / 0.5) : 0;

  return (
    <svg className="rr-sv" viewBox="0 0 600 440" aria-hidden="true">
      <g className="rr-sv-fade" style={{ opacity: dim ? 0.22 : 1 }}>
        {/* wires */}
        <Wire d={`M${TF.api.x + TF.api.w} ${cly} H${TF.cls.x}`} hot={step === 1} />
        <Wire d={`M${cax} ${TF.cls.y} V${TF.cache.y + TF.cache.h}`} hot={step === 1 || step === 2} />
        <Wire d={`M${TF.cache.x + TF.cache.w} ${TF.cache.y + 42} H${TF.gem.x}`} dashed hot={step === 2} />
        <Wire d={`M${TF.cls.x + TF.cls.w} ${cly} H${TF.route.x}`} hot={step === 3} />
        <Wire d={`M${TF.api.x + 70} ${TF.api.y + TF.api.h} V${TF.csv.y}`} hot={step === 4} />
        <text className="rr-sv-m" x={(TF.cache.x + TF.cache.w + TF.gem.x) / 2} y={TF.cache.y + 60} textAnchor="middle">
          on a miss
        </text>
        <text className="rr-sv-m" x={TF.api.x + 78} y={TF.csv.y - 16}>
          bulk uploads
        </text>

        <Box b={TF.api} label="Express API" sub="JWT · rate limit" on={on.api} hot={step === 0} />
        <Box b={TF.cls} label="Classification" sub="what kind of task" on={on.cls} hot={step === 1} />
        <Box b={TF.cache} label="TTL cache" sub="by request params" on={on.cache} hot={step === 2} />
        <Box b={TF.gem} label="Gemini API" sub={step === 2 ? `calls: ${calls}` : 'Google'} on={on.gem} />
        <Box b={TF.route} label="Routing" sub="where next" on={on.route} hot={step === 3} />
        <Box b={TF.csv} label="CSV upload" sub="one big file" on={on.csv} hot={step === 4} />

        {/* the three "next step" trays under Routing */}
        {TYPES.map((c, k) => (
          <g key={c} className="rr-sv-fade" style={{ opacity: step >= 3 ? 1 : 0.3 }}>
            <rect className="rr-sv-tray" x={452 + k * 42} y={288} width="36" height="130" rx="6" />
            <circle cx={452 + k * 42 + 18} cy={300} r="4" fill={c} />
          </g>
        ))}

        {/* step 0: the JWT check */}
        {step === 0 && t > 0.45 && (
          <g transform={`translate(${TF.api.x + TF.api.w - 6} ${TF.api.y - 2})`}>
            <rect className="rr-hall-pin" x="-34" y="-12" width="68" height="18" rx="9" />
            <text className="rr-hall-pin-text" x="0" y="0.5" textAnchor="middle">
              JWT ✓
            </text>
          </g>
        )}

        {/* step 1: classify asks Gemini (through the cache) */}
        {step === 1 && ask > 0 && ask < 1 && (
          <Dot
            x={ask < 0.4 ? cax : ask < 0.7 ? lerp(cax, mid(TF.gem)[0], (ask - 0.4) / 0.3) : lerp(mid(TF.gem)[0], cax, (ask - 0.7) / 0.3)}
            y={ask < 0.4 ? lerp(TF.cls.y, TF.cache.y + 42, ask / 0.4) : TF.cache.y + 42}
          />
        )}

        {/* step 2: the lookups */}
        {step >= 2 &&
          LOOKUPS.map((hit, j) => {
            const shown = j < done;
            return (
              <g key={j} style={{ opacity: shown ? 1 : 0.18 }}>
                <rect
                  className={hit ? 'rr-sv-hit' : 'rr-sv-miss'}
                  x={TF.cache.x + 12 + j * 21}
                  y={TF.cache.y + TF.cache.h - 26}
                  width="17"
                  height="16"
                  rx="3"
                />
                <text className="rr-sv-mini" x={TF.cache.x + 20.5 + j * 21} y={TF.cache.y + TF.cache.h - 14.5} textAnchor="middle">
                  {shown ? (hit ? 'H' : 'M') : ''}
                </text>
              </g>
            );
          })}
        {step === 2 && cur !== null && (
          <Dot
            x={f < 0.5 || cur === 1 ? cax : lerp(cax, mid(TF.gem)[0], (f - 0.5) * 2)}
            y={f < 0.5 ? lerp(TF.cls.y, TF.cache.y + TF.cache.h, f * 2) : cur === 1 ? lerp(TF.cache.y + TF.cache.h, TF.cls.y, (f - 0.5) * 2) : TF.cache.y + 42}
          />
        )}

        {/* step 4: the CSV splits into batches */}
        {step === 4 &&
          SPEEDS.map((sp, j) => {
            const split = eo((t - 0.05) * 4);
            const p = clamp01((t - 0.25 - j * 0.05) * sp * 1.5);
            const y = lerp(TF.csv.y + 30, TF.csv.y - 6 + j * 22, split);
            return (
              <g key={j} style={{ opacity: split }}>
                <text className="rr-sv-m" x={196} y={y + 9}>
                  batch {j + 1}
                </text>
                <rect className="rr-sv-track" x={256} y={y} width={150} height={11} rx="5.5" />
                <rect className="rr-sv-fill" x={256} y={y} width={150 * p} height={11} rx="5.5" />
                {p >= 1 && (
                  <text className="rr-sv-m rr-sv-ok" x={414} y={y + 9}>
                    ✓
                  </text>
                )}
              </g>
            );
          })}

        {tokens.map((k) => (
          <Token key={k.key} x={k.x} y={k.y} color={k.color} />
        ))}
      </g>

      {/* step 5: CI/CD */}
      {step === 5 && (
        <g transform={`translate(300 ${lerp(250, 210, eo(t * 3))})`} style={{ opacity: eo(t * 3) }}>
          <rect className="rr-sv-card" x="-230" y="-110" width="460" height="220" rx="16" />
          <text className="rr-sv-t" x="-206" y="-78">
            GitHub Actions
          </text>
          <text className="rr-sv-m" x="-206" y="-60">
            on every push and pull request
          </text>
          {['build', 'test · Jest', 'deploy'].map((s, k) => {
            const ok = t > 0.2 + k * 0.2;
            const x = -150 + k * 150;
            return (
              <g key={s}>
                {k > 0 && <Wire d={`M${x - 128} -6 H${x - 22}`} p={clamp01((t - 0.1 - k * 0.2) * 5)} hot />}
                <circle className={ok ? 'rr-sv-stage is-ok' : 'rr-sv-stage'} cx={x} cy="-6" r="20" />
                <text className="rr-sv-t rr-sv-on" x={x} y="-1" textAnchor="middle">
                  {ok ? '✓' : k + 1}
                </text>
                <text className="rr-sv-m" x={x} y="32" textAnchor="middle">
                  {s}
                </text>
              </g>
            );
          })}
          {t > 0.8 && (
            <>
              <g transform="translate(-104 72)">
                <rect className="rr-hall-link" x="-90" y="-14" width="180" height="26" rx="13" />
                <text className="rr-sv-m" x="0" y="3.5" textAnchor="middle">
                  frontend → Vercel
                </text>
              </g>
              <g transform="translate(104 72)">
                <rect className="rr-hall-link" x="-100" y="-14" width="200" height="26" rx="13" />
                <text className="rr-sv-m" x="0" y="3.5" textAnchor="middle">
                  Docker backend → Render
                </text>
              </g>
            </>
          )}
        </g>
      )}

      {step === 0 && t > 0.5 && <Cap>every request: JWT checked · rate limited</Cap>}
      {step === 2 && done > 0 && (
        <Cap accent>
          {hits} of {done} answered from the cache
        </Cap>
      )}
      {step === 3 && <Cap>separate layers · a new type touches only its own</Cap>}
      {step === 4 && t > 0.3 && <Cap>each batch runs on its own · no timeouts</Cap>}
    </svg>
  );
}

/* ========================== Futures trading bot ========================== */
const N = 62;
const price = (i) => 100 + 14 * Math.sin(i / 6.5) + 6 * Math.sin(i / 2.1 + 1) + (rand(i, 5) - 0.5) * 5;
const CANDLES = Array.from({ length: N }, (_, i) => {
  const open = price(i - 1);
  const close = price(i);
  return {
    open,
    close,
    high: Math.max(open, close) + rand(i, 7) * 3,
    low: Math.min(open, close) - rand(i, 9) * 3,
  };
});
const LO = Math.min(...CANDLES.map((c) => c.low));
const HI = Math.max(...CANDLES.map((c) => c.high));
const cx = (i) => 52 + i * 7.9;
const cy = (p) => lerp(232, 44, (p - LO) / (HI - LO));
// The MARKET order fills at a local high, so the price can fall to the LIMIT later.
const MKT = (() => {
  let best = 24;
  for (let i = 24; i <= 38; i++) if (CANDLES[i].close > CANDLES[best].close) best = i;
  return best;
})();
// The LIMIT price sits below the market, most of the way down to a later dip.
const LIMIT = (() => {
  const later = CANDLES.slice(MKT + 4, N - 4).map((c) => c.low);
  return lerp(CANDLES[MKT].close, Math.min(...later), 0.75);
})();
const FILL = CANDLES.findIndex((c, i) => i > MKT + 3 && c.low <= LIMIT);

const BB = {
  ui: { x: 16, y: 300, w: 124, h: 64 },
  api: { x: 162, y: 300, w: 124, h: 64 },
  lib: { x: 308, y: 300, w: 124, h: 64 },
  ex: { x: 454, y: 300, w: 130, h: 64 },
};
const ROW = [BB.ui, BB.api, BB.lib, BB.ex];
// a point along the bottom row: 0 = web client … 3 = exchange
// It rides the wires between boxes, so it never sits on a box's text.
function along(k) {
  const i = Math.max(0, Math.min(2, Math.ceil(k) - 1));
  const f = clamp01(k - i);
  return [lerp(ROW[i].x + ROW[i].w, ROW[i + 1].x, f), BB.ui.y + 32];
}

function Marker({ i, p, label }) {
  const x = cx(i);
  const y = cy(p);
  return (
    <g>
      <circle className="rr-sv-fillmark" cx={x} cy={y} r="6.5" />
      <g transform={`translate(${x} ${y - 16})`}>
        <rect className="rr-hall-pin" x="-50" y="-12" width="100" height="17" rx="8.5" />
        <text className="rr-hall-pin-text" x="0" y="0" textAnchor="middle">
          {label}
        </text>
      </g>
    </g>
  );
}

const LOGS = [
  ['INFO', 'order received · MARKET'],
  ['INFO', 'order placed · testnet'],
  ['INFO', 'order received · LIMIT'],
  ['ERROR', 'order rejected · logged'],
  ['INFO', 'LIMIT filled · testnet'],
];

export function TradingBot({ step, t }) {
  const shown =
    step === 0 ? 30 : step === 1 ? 30 + Math.round(clamp01(t * 1.8) * (MKT + 1 - 30)) : step === 2 ? MKT + 1 + Math.round(t * (N - MKT - 1)) : N;
  const mkt = (step === 1 && t > 0.6) || step > 1;
  const lim = step >= 2;
  const limFilled = step > 2 || (step === 2 && shown > FILL);
  // a packet on the bottom row
  let pkt = null;
  if (step === 0) pkt = clamp01((t - 0.3) * 2) * 1;
  if (step === 1 && t > 0.55) pkt = 1 + clamp01((t - 0.55) * 3) * 2;
  if (step === 2 && limFilled) pkt = 1 + clamp01((shown - FILL) / 6) * 2;
  if (step === 3) pkt = ((t * 2) % 1) * 3;
  const stamp = step === 3 ? eo((t - 0.25) * 3) : step > 3 ? 1 : 0;

  return (
    <svg className="rr-sv" viewBox="0 0 600 440" aria-hidden="true">
      <g className="rr-sv-fade" style={{ opacity: step === 0 || step === 4 ? 0.28 : 1 }}>
        <rect className="rr-sv-panel" x="30" y="26" width="552" height="226" rx="12" />
        {CANDLES.slice(0, shown).map((c, i) => {
          const up = c.close >= c.open;
          return (
            <g key={i}>
              <line className="rr-sv-wick" x1={cx(i)} x2={cx(i)} y1={cy(c.high)} y2={cy(c.low)} />
              <rect
                x={cx(i) - 2.8}
                y={cy(Math.max(c.open, c.close))}
                width="5.6"
                height={Math.max(1.5, Math.abs(cy(c.open) - cy(c.close)))}
                fill={up ? GREEN : RED}
              />
            </g>
          );
        })}
        {lim && (
          <g>
            <line className="rr-sv-limit" x1={cx(MKT)} x2={cx(N - 1) + 8} y1={cy(LIMIT)} y2={cy(LIMIT)} />
            <text className="rr-sv-m rr-sv-ma" x={cx(N - 1) + 6} y={cy(LIMIT) + 16} textAnchor="end">
              LIMIT
            </text>
          </g>
        )}
        {mkt && <Marker i={MKT} p={CANDLES[MKT].close} label="MARKET · filled" />}
        {limFilled && <Marker i={FILL} p={LIMIT} label="LIMIT · filled" />}
        {step === 2 && !limFilled && (
          <text className="rr-sv-m" x="300" y="246" textAnchor="middle">
            waiting for the price…
          </text>
        )}
      </g>

      {/* the order slip */}
      {step === 0 && (
        <g transform={`translate(306 ${lerp(160, 140, eo(t * 2))})`} style={{ opacity: eo(t * 2.5) }}>
          <rect className="rr-sv-card" x="-120" y="-96" width="240" height="178" rx="14" />
          <text className="rr-sv-m" x="-98" y="-66">
            NEW ORDER
          </text>
          {[
            ['side', 'BUY'],
            ['type', 'MARKET or LIMIT'],
            ['venue', 'Binance Futures'],
            ['via', 'REST → FastAPI'],
          ].map(([k, v], j) => (
            <g key={k} style={{ opacity: clamp01((t - 0.1 - j * 0.1) * 5) }}>
              <text className="rr-sv-m" x="-98" y={-34 + j * 28}>
                {k}
              </text>
              <text className="rr-sv-t" x="-30" y={-34 + j * 28}>
                {v}
              </text>
            </g>
          ))}
        </g>
      )}

      {/* the logs */}
      {step === 4 && (
        <g style={{ opacity: eo(t * 3) }}>
          <rect className="rr-sv-card" x="70" y="34" width="460" height="214" rx="14" />
          <text className="rr-sv-m" x="94" y="62">
            LOG
          </text>
          {LOGS.map(([lv, msg], j) => (
            <g key={j} style={{ opacity: clamp01((t * 7 - j - 0.3) * 2) }}>
              <text className={`rr-sv-log${lv === 'ERROR' ? ' rr-sv-ma' : ''}`} x="94" y={92 + j * 26}>
                {lv.padEnd(5, ' ')}
              </text>
              <text className={`rr-sv-log${lv === 'ERROR' ? ' rr-sv-ma' : ''}`} x="158" y={92 + j * 26}>
                {msg}
              </text>
            </g>
          ))}
          {t > 0.85 && (
            <g transform="translate(410 62)">
              <rect className="rr-hall-pin" x="-58" y="-13" width="116" height="19" rx="9.5" />
              <text className="rr-hall-pin-text" x="0" y="0" textAnchor="middle">
                pytest ✓
              </text>
            </g>
          )}
        </g>
      )}

      {/* the bottom row: client → service → library → exchange */}
      {[0, 1, 2].map((k) => (
        <Wire
          key={k}
          d={`M${ROW[k].x + ROW[k].w} ${ROW[k].y + 32} H${ROW[k + 1].x}`}
          hot={pkt !== null && pkt > k}
        />
      ))}
      <Box b={BB.ui} label="Web client" sub="Vercel" on={step === 0 || step === 3} />
      <Box b={BB.api} label="FastAPI" sub="MARKET · LIMIT" hot={step < 3} />
      <Box b={BB.lib} label="python-binance" sub="client library" on={step >= 1} />
      <Box b={BB.ex} label="Binance Futures" sub="Testnet" on={step >= 1} hot={step === 3} />
      {pkt !== null && <Dot x={along(pkt)[0]} y={along(pkt)[1]} />}

      {stamp > 0 && (
        <g transform={`translate(${mid(BB.ex)[0]} ${BB.ex.y - 22}) rotate(-8) scale(${lerp(1.8, 1, stamp)})`} style={{ opacity: stamp }}>
          <rect className="rr-sv-stamp" x="-62" y="-15" width="124" height="28" rx="5" />
          <text className="rr-sv-stamp-t" x="0" y="5" textAnchor="middle">
            TESTNET
          </text>
        </g>
      )}

      {step === 1 && mkt && <Cap>filled straight away, at the price now</Cap>}
      {step === 2 && limFilled && <Cap accent>the price came down to the limit · filled</Cap>}
      {step === 3 && <Cap accent>every order goes to the testnet · no real money</Cap>}
      {step === 4 && <Cap>structured errors and logs around every order</Cap>}
    </svg>
  );
}

/* ================================ SwiftMart ================================ */
const DESK = { x: 30, y: 26, w: 540, h: 384 };
const PHONE = { x: 196, y: 12, w: 208, h: 396 };
const ART = [RED, BLUE, SUN, GREEN, BLUE, RED];
const HEAD = 42;

function cardRect(f, i, phone) {
  const inner = { x: f.x + 14, y: f.y + HEAD + 12, w: f.w - 28, h: f.h - HEAD - 26 };
  if (phone) {
    const h = (inner.h - 5 * 8) / 6;
    return { x: inner.x, y: inner.y + i * (h + 8), w: inner.w, h };
  }
  const w = (inner.w - 24) / 3;
  const h = (inner.h - 12) / 2;
  return { x: inner.x + (i % 3) * (w + 12), y: inner.y + Math.floor(i / 3) * (h + 12), w, h };
}
const mixRect = (a, b, m) => ({ x: lerp(a.x, b.x, m), y: lerp(a.y, b.y, m), w: lerp(a.w, b.w, m), h: lerp(a.h, b.h, m) });
const addBtn = (r) => [r.x + r.w - 17, r.y + r.h - 15];

function Product({ r, m, color, a = 1 }) {
  // the picture: top of the card on desktop, a square on the left on a phone
  const img = {
    x: lerp(r.x + 8, r.x + 6, m),
    y: lerp(r.y + 8, r.y + 6, m),
    w: lerp(r.w - 16, r.h - 12, m),
    h: lerp(r.h * 0.6, r.h - 12, m),
  };
  const tx = lerp(r.x + 10, r.x + r.h + 2, m);
  const ty = lerp(r.y + r.h * 0.6 + 26, r.y + 16, m);
  const [bx, by] = addBtn(r);
  return (
    <g style={{ opacity: a }} transform={`translate(0 ${(1 - a) * 14})`}>
      <rect className="rr-sv-box" x={r.x} y={r.y} width={r.w} height={r.h} rx="8" />
      <rect x={img.x} y={img.y} width={img.w} height={img.h} rx="5" fill={color} opacity="0.85" />
      <circle cx={img.x + img.w / 2} cy={img.y + img.h / 2} r={Math.min(img.w, img.h) * 0.22} fill="#ffffff" opacity="0.8" />
      <rect className="rr-sv-ink" x={tx} y={ty - 6} width={Math.max(10, r.w * lerp(0.45, 0.4, m))} height="5" rx="2.5" />
      <rect className="rr-sv-bar" x={tx} y={ty + 4} width={Math.max(8, r.w * 0.22)} height="5" rx="2.5" />
      <rect className="rr-sv-add" x={bx - 11} y={by - 8} width="22" height="16" rx="8" />
      <text className="rr-sv-add-t" x={bx} y={by + 4} textAnchor="middle">
        +
      </text>
    </g>
  );
}

function CartIcon({ x, y, n, bump }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path className="rr-sv-cart" d="M-12 -7 h4 l3 12 h13 l3 -9 h-17" />
      <circle className="rr-sv-ink" cx="-2" cy="9" r="2" />
      <circle className="rr-sv-ink" cx="7" cy="9" r="2" />
      {n > 0 && (
        <g transform={`translate(12 -9) scale(${1 + bump * 0.5})`}>
          <circle className="rr-sv-dot" cx="0" cy="0" r="8" />
          <text className="rr-sv-badge" x="0" y="3.5" textAnchor="middle">
            {n}
          </text>
        </g>
      )}
    </g>
  );
}

function Pointer({ x, y, down }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${down ? 0.86 : 1})`} className="rr-hall-cursor">
      <path d="M0 0 L0 16 L4.5 12 L8 19 L10.5 18 L7 11 L12.5 11 Z" />
    </g>
  );
}

const EMAIL = 'shopper@mail.com';

export function SwiftMartStore({ step, t }) {
  // 0 = desktop, 1 = phone
  const m = step === 3 ? eo((t - 0.1) * 1.5) : step === 4 ? 1 - eo(t * 3) : 0;
  const f = mixRect(DESK, PHONE, m);
  const cards = ART.map((c, i) => mixRect(cardRect(DESK, i, false), cardRect(PHONE, i, true), m));
  const cart = [f.x + f.w - 30, f.y + HEAD / 2 + 1];

  // step 1: the cursor adds two products
  const picks = [1, 3];
  let ptr = null;
  let fly = null;
  let count = step > 1 ? 2 : 0;
  let bump = 0;
  if (step === 1) {
    const [b1x, b1y] = addBtn(cards[picks[0]]);
    const [b2x, b2y] = addBtn(cards[picks[1]]);
    if (t < 0.3) ptr = [lerp(300, b1x, eo(t / 0.3)), lerp(400, b1y, eo(t / 0.3)), false];
    else if (t < 0.55) ptr = [b1x, b1y, t < 0.36];
    else if (t < 0.7) ptr = [lerp(b1x, b2x, eo((t - 0.55) / 0.15)), lerp(b1y, b2y, eo((t - 0.55) / 0.15)), false];
    else ptr = [b2x, b2y, t < 0.76];
    const leg = (s, e, from) => {
      const k = clamp01((t - s) / (e - s));
      if (k <= 0 || k >= 1) return null;
      const [ax, ay] = from;
      return { x: lerp(ax, cart[0], k), y: lerp(ay, cart[1], k) - Math.sin(k * Math.PI) * 70, k, color: ART[picks[s < 0.5 ? 0 : 1]] };
    };
    fly = leg(0.32, 0.55, [b1x, b1y]) || leg(0.72, 0.92, [b2x, b2y]);
    count = (t >= 0.55 ? 1 : 0) + (t >= 0.92 ? 1 : 0);
    bump = t >= 0.55 && t < 0.62 ? 1 - (t - 0.55) / 0.07 : t >= 0.92 && t < 0.99 ? 1 - (t - 0.92) / 0.07 : 0;
  }

  // step 2: the store, and the cart drawer it fills
  const store = step === 2 ? eo(t * 2.5) : 0;
  const drawer = step === 2 ? eo((t - 0.35) * 2.5) : 0;
  // step 4: sign in
  const modal = step === 4 ? clamp01((t - 0.25) * 6) * (1 - clamp01((t - 0.84) * 10)) : 0;
  const typed = step === 4 ? Math.round(clamp01((t - 0.36) / 0.25) * EMAIL.length) : 0;
  const signed = step === 4 && t > 0.84;

  return (
    <svg className="rr-sv" viewBox="0 0 600 440" aria-hidden="true">
      {/* the browser window */}
      <rect className="rr-sv-card" x={f.x} y={f.y} width={f.w} height={f.h} rx={lerp(14, 26, m)} />
      <line className="rr-sv-rule" x1={f.x} x2={f.x + f.w} y1={f.y + HEAD} y2={f.y + HEAD} />
      <text className="rr-sv-t" x={f.x + 16} y={f.y + 27}>
        SwiftMart
      </text>
      {signed ? (
        <g transform={`translate(${cart[0] - 34} ${cart[1]})`}>
          <circle className="rr-sv-dot" cx="0" cy="0" r="10" />
          <text className="rr-sv-badge" x="0" y="4" textAnchor="middle">
            ✓
          </text>
        </g>
      ) : (
        m < 0.5 && (
          <g transform={`translate(${cart[0] - 66} ${cart[1]})`} style={{ opacity: 1 - m * 2 }}>
            <rect className="rr-hall-link" x="-28" y="-11" width="56" height="22" rx="11" />
            <text className="rr-sv-m" x="0" y="4" textAnchor="middle">
              Sign in
            </text>
          </g>
        )
      )}
      <CartIcon x={cart[0]} y={cart[1]} n={count} bump={bump} />

      {cards.map((r, i) => (
        <Product key={i} r={r} m={m} color={ART[i]} a={step === 0 ? eo(t * 2.2 - i * 0.16) : 1} />
      ))}

      {fly && (
        <rect x={fly.x - 9} y={fly.y - 9} width="18" height="18" rx="4" fill={fly.color} transform={`rotate(${fly.k * 220} ${fly.x} ${fly.y})`} />
      )}
      {ptr && <Pointer x={ptr[0]} y={ptr[1]} down={ptr[2]} />}

      {/* step 2: one Redux store feeds the badge and the drawer */}
      {step === 2 && (
        <>
          <rect x={DESK.x} y={DESK.y + HEAD} width={DESK.w} height={DESK.h - HEAD} fill="#ffffff" opacity={0.55 * store} rx="0" />
          <g style={{ opacity: drawer }} transform={`translate(${(1 - drawer) * 60} 0)`}>
            <rect className="rr-sv-card" x={DESK.x + DESK.w - 196} y={DESK.y + HEAD + 8} width="184" height="214" rx="12" />
            <text className="rr-sv-m" x={DESK.x + DESK.w - 180} y={DESK.y + HEAD + 32}>
              CART · 2 ITEMS
            </text>
            {picks.map((p, j) => (
              <g key={p} transform={`translate(${DESK.x + DESK.w - 180} ${DESK.y + HEAD + 48 + j * 52})`}>
                <rect x="0" y="0" width="38" height="38" rx="6" fill={ART[p]} opacity="0.85" />
                <rect className="rr-sv-ink" x="48" y="10" width="80" height="5" rx="2.5" />
                <rect className="rr-sv-bar" x="48" y="22" width="44" height="5" rx="2.5" />
              </g>
            ))}
          </g>
          <Wire d={`M${addBtn(cards[1])[0]} ${addBtn(cards[1])[1] + 10} C 270 330, 240 340, 214 352`} p={store} hot />
          {/* the store feeds the drawer and the header badge */}
          <Wire d={`M310 366 C 360 366, 360 290, ${DESK.x + DESK.w - 196} 290`} p={clamp01((t - 0.3) * 3)} hot />
          <Wire d={`M${cart[0]} ${DESK.y + HEAD + 8} V${cart[1] + 12}`} p={clamp01((t - 0.55) * 4)} hot />
          <g transform={`translate(214 ${lerp(390, 366, store)})`} style={{ opacity: store }}>
            <rect className="rr-sv-store" x="-96" y="-24" width="192" height="44" rx="22" />
            <text className="rr-sv-t rr-sv-on" x="0" y="3" textAnchor="middle">
              Redux Toolkit store
            </text>
          </g>
          {t > 0.15 && (
            <text className="rr-sv-m rr-sv-ma" x="236" y="318">
              addToCart
            </text>
          )}
        </>
      )}

      {/* step 4: the sign-in card */}
      {modal > 0 && (
        <g style={{ opacity: modal }}>
          <rect x={f.x} y={f.y + HEAD} width={f.w} height={f.h - HEAD} fill="#1d1d1b" opacity="0.18" />
          <g transform={`translate(300 ${lerp(250, 236, modal)})`}>
            <rect className="rr-sv-card" x="-130" y="-104" width="260" height="200" rx="14" />
            <text className="rr-sv-t" x="-106" y="-72">
              Sign in
            </text>
            <rect className="rr-sv-field" x="-106" y="-56" width="212" height="32" rx="8" />
            <text className="rr-sv-m" x="-94" y="-35">
              {EMAIL.slice(0, typed)}
              {typed < EMAIL.length && t > 0.34 ? '|' : ''}
            </text>
            <rect className="rr-sv-field" x="-106" y="-14" width="212" height="32" rx="8" />
            <text className="rr-sv-m" x="-94" y="7">
              {t > 0.64 ? '•'.repeat(Math.min(8, Math.round((t - 0.64) * 80))) : ''}
            </text>
            <rect className="rr-sv-store" x="-106" y="34" width="212" height="34" rx="17" style={{ opacity: t > 0.76 ? 0.75 : 1 }} />
            <text className="rr-sv-t rr-sv-on" x="0" y="56" textAnchor="middle">
              Sign in
            </text>
          </g>
        </g>
      )}

      {step === 0 && t > 0.4 && <Cap>listings from a REST API · reusable components</Cap>}
      {step === 1 && count > 0 && <Cap accent>cart: {count} {count === 1 ? 'item' : 'items'}</Cap>}
      {step === 3 && <Cap>{m > 0.5 ? 'phone · one column' : 'desktop · three columns'} · Tailwind CSS</Cap>}
      {step === 4 && signed && <Cap accent>signed in</Cap>}
    </svg>
  );
}
