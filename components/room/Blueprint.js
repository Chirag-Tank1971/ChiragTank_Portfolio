import { useEffect, useRef, useState } from 'react';

/* --------------------------------------------------------------------------
   Architecture diagram for a case file. Nodes sit on a CSS grid; the
   connectors are measured from the rendered nodes (so they follow any
   layout) and drawn as right-angled SVG paths with a travelling dash.
     nodes: [{ id, label, sub, host, col, row }]
     edges: [[fromId, toId, label?, dashed?]]
   -------------------------------------------------------------------------- */
const GAP_OUT = 22; // how far a connector leaves its node before turning

function route(a, b) {
  // Same column: straight down (or up) between the boxes.
  if (Math.abs(a.cx - b.cx) < 4) {
    const down = b.top > a.top;
    const y0 = down ? a.bottom : a.top;
    const y1 = down ? b.top : b.bottom;
    return { d: `M${a.cx},${y0} V${y1}`, lx: a.cx + 10, ly: (y0 + y1) / 2, vertical: true };
  }
  // Otherwise: out of the right side, turn, then into the left side.
  const x0 = a.right;
  const x1 = b.left;
  const turn = x0 + GAP_OUT;
  const dy = b.cy - a.cy;
  if (Math.abs(dy) < 2) return { d: `M${x0},${a.cy} H${x1}`, lx: (x0 + x1) / 2, ly: a.cy - 9, vertical: false };
  const d = `M${x0},${a.cy} H${turn} V${b.cy} H${x1}`;
  // A long vertical run has room for the label, centred on it; the last
  // horizontal stub is narrower than most labels.
  if (Math.abs(dy) > 80) return { d, lx: turn, ly: a.cy + dy / 2, vertical: false };
  return { d, lx: (turn + x1) / 2, ly: b.cy - 9, vertical: false };
}

export default function Blueprint({ nodes, edges, footer }) {
  const wrap = useRef(null);
  const boxes = useRef({});
  const [lines, setLines] = useState({ w: 0, h: 0, paths: [] });
  const cols = Math.max(...nodes.map((n) => n.col)) + 1;
  const rows = Math.max(...nodes.map((n) => n.row)) + 1;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return undefined;
    const measure = () => {
      const base = el.getBoundingClientRect();
      const rect = (id) => {
        const r = boxes.current[id]?.getBoundingClientRect();
        if (!r) return null;
        const left = r.left - base.left;
        const top = r.top - base.top;
        return { left, top, right: left + r.width, bottom: top + r.height, cx: left + r.width / 2, cy: top + r.height / 2 };
      };
      const paths = edges
        .map(([from, to, label, dashed]) => {
          const a = rect(from);
          const b = rect(to);
          if (!a || !b) return null;
          return { key: `${from}-${to}`, label, dashed, ...route(a, b) };
        })
        .filter(Boolean);
      setLines({ w: base.width, h: base.height, paths });
    };
    // ResizeObserver also fires once on observe, which does the first draw.
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [edges]);

  return (
    <figure className="rr-bp">
      <div className="rr-bp-scroll">
        <div
          ref={wrap}
          className="rr-bp-grid"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(150px, 1fr))`, gridTemplateRows: `repeat(${rows}, auto)`, minWidth: cols * 150 + (cols - 1) * 92 }}
        >
          <svg className="rr-bp-lines" width={lines.w} height={lines.h} aria-hidden="true">
            <defs>
              <marker id="rr-bp-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" />
              </marker>
            </defs>
            {lines.paths.map((p) => (
              <g key={p.key}>
                <path d={p.d} className={`rr-bp-line ${p.dashed ? 'is-dashed' : ''}`} markerEnd="url(#rr-bp-arrow)" />
                <path d={p.d} className="rr-bp-flow" />
              </g>
            ))}
          </svg>
          {lines.paths
            .filter((p) => p.label)
            .map((p) => (
              <span
                key={`l-${p.key}`}
                className={`rr-bp-label ${p.vertical ? 'is-vertical' : ''}`}
                style={{ left: p.lx, top: p.ly }}
              >
                {p.label}
              </span>
            ))}
          {nodes.map((n) => (
            <div
              key={n.id}
              ref={(el) => {
                boxes.current[n.id] = el;
              }}
              className="rr-bp-node"
              style={{ gridColumn: n.col + 1, gridRow: n.row + 1 }}
            >
              <strong>{n.label}</strong>
              {n.sub && <span className="rr-bp-sub">{n.sub}</span>}
              {n.host && <span className="rr-bp-host">{n.host}</span>}
            </div>
          ))}
        </div>
      </div>
      {footer && <figcaption className="rr-bp-foot rr-mono">{footer}</figcaption>}
    </figure>
  );
}
