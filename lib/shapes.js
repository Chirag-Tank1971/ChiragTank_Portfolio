// Point-set generators for the particle stage. Every generator returns a
// Float32Array of N * 3 world-space positions, roughly centred on the origin
// and fitted inside a box about 4.2 wide and 3.2 tall.
//
// Most shapes are drawn on an offscreen 2D canvas and then sampled: dark or
// opaque pixels become points. That keeps every shape procedural, with no
// 3D models to download.

const BOX_W = 4.2;
const BOX_H = 3.0;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
}

// Sample N points from a canvas. `weightAt(i, data)` returns 0..1 for pixel i.
// `depthAt(x, y)` returns the z for a sampled pixel (in pixel units).
// `shadeAt(i, data)` (optional) gives each point a 0..1 brightness, returned
// on the result as `.shade`; shapes without it are drawn at full brightness.
// `colorAt(i, data)` (optional) returns [r, g, b] in 0..1 per point, returned
// as `.color`; shapes without it take the page tone's dot colour.
function sampleCanvas(ctx, w, h, N, { weightAt, depthAt, shadeAt, colorAt, jitterZ = 0.12, seed = 1, scale }) {
  const { data } = ctx.getImageData(0, 0, w, h);
  const cand = [];
  const weights = [];
  const shades = [];
  const colors = [];
  for (let i = 0, p = 0; p < w * h; p++, i += 4) {
    const wgt = weightAt(i, data);
    if (wgt > 0.004) {
      cand.push(p);
      weights.push(wgt);
      shades.push(shadeAt ? shadeAt(i, data) : 1);
      if (colorAt) colors.push(colorAt(i, data));
    }
  }
  const out = new Float32Array(N * 3);
  const shade = new Float32Array(N).fill(1);
  const color = colorAt ? new Float32Array(N * 3) : null;
  out.shade = shade;
  out.color = color;
  if (!cand.length) return out;
  // Normalise weights so the densest pixel is always accepted.
  let wmax = 0;
  for (const v of weights) if (v > wmax) wmax = v;
  for (let j = 0; j < weights.length; j++) weights[j] /= wmax;

  // Bounding box of the drawing, so we can centre and fit it.
  let minX = w, maxX = 0, minY = h, maxY = 0;
  for (const p of cand) {
    const x = p % w, y = (p / w) | 0;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const bw = Math.max(1, maxX - minX), bh = Math.max(1, maxY - minY);
  const s = scale || Math.min(BOX_W / bw, BOX_H / bh);
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;

  const rand = mulberry32(seed);
  let k = 0, guard = 0;
  const place = (j) => {
    const p = cand[j];
    const px = (p % w) + rand() - 0.5;
    const py = ((p / w) | 0) + rand() - 0.5;
    const z = depthAt ? depthAt(p % w, (p / w) | 0) * s : 0;
    out[k * 3] = (px - cx) * s;
    out[k * 3 + 1] = -(py - cy) * s;
    out[k * 3 + 2] = z + (rand() - 0.5) * jitterZ;
    shade[k] = shades[j];
    if (color) color.set(colors[j], k * 3);
    k++;
  };
  while (k < N && guard < N * 200) {
    guard++;
    const j = (rand() * cand.length) | 0;
    if (rand() > weights[j]) continue;
    place(j);
  }
  // If rejection sampling ran short, repeat earlier points.
  const filled = Math.max(1, k);
  for (; k < N; k++) {
    const src = (k * 7919) % filled;
    out[k * 3] = out[src * 3];
    out[k * 3 + 1] = out[src * 3 + 1];
    out[k * 3 + 2] = out[src * 3 + 2];
    shade[k] = shade[src];
    if (color) color.copyWithin(k * 3, src * 3, src * 3 + 3);
  }
  return out;
}

const alphaWeight = (i, d) => d[i + 3] / 255;

/* ---------- Portrait: the photo as a stippled bust (Andrey-style) ---------- */
// `cropTo` is the fraction of the photo's height to keep from the top: the
// photo is full length, and a head-to-crossed-arms bust gives the face far
// more points than the whole figure would.
export function portraitShape(img, N, { cropTo = 0.365 } = {}) {
  const srcH = Math.round(img.naturalHeight * cropTo);
  const w = 520;
  const h = Math.round((srcH / img.naturalWidth) * w);
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.drawImage(img, 0, 0, img.naturalWidth, srcH, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  // Colours come from a slightly smoothed copy: one pixel per dot would
  // turn the shirt's weave and the beard into black-and-white speckle.
  const [, soft] = makeCanvas(w, h);
  soft.filter = 'blur(0.6px)';
  soft.drawImage(canvas, 0, 0);
  const softData = soft.getImageData(0, 0, w, h).data;

  // The photo is a cut-out on a transparent background: alpha is the mask.
  const isFg = (i) => data[i + 3] > 100;

  // Per-row extent of the figure, used to give the bust a rounded volume.
  const rows = [];
  for (let y = 0; y < h; y++) {
    let a = -1, b = -1;
    for (let x = 0; x < w; x++) {
      if (isFg((y * w + x) * 4)) {
        if (a < 0) a = x;
        b = x;
      }
    }
    rows.push([a, b]);
  }

  // The photo's real colours, from the smoothed copy. Dots leave paper
  // between them, which reads as paler colour, so saturation gets a small
  // boost; highlights are capped a little below white so they still show.
  const colorAt = (i) => {
    const rgb = [softData[i] / 255, softData[i + 1] / 255, softData[i + 2] / 255];
    const l = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
    return rgb.map((c) => Math.min(0.86, Math.max(0, (l + (c - l) * 1.35) * 0.92)));
  };
  // A shallow relief rather than a full cylinder, so the face and arms
  // keep their shape when the bust turns.
  const relief = {
    at: (x, y) => {
      const [a, b] = rows[y];
      if (a < 0) return 0;
      const hw = Math.max(1, (b - a) / 2);
      const u = (x - (a + b) / 2) / hw;
      return Math.sqrt(Math.max(0, 1 - u * u)) * Math.min(hw, w * 0.22) * 0.4;
    },
  };

  // Halftone: the dots sit on a regular honeycomb grid over the figure, like
  // a printed photo, so the paper between them is an even pattern rather
  // than random white flecks. Darker areas get bigger dots (via shade).
  let minX = w, maxX = 0, minY = h, maxY = 0, area = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!isFg((y * w + x) * 4)) continue;
      area++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  // About half the particles make the grid; the rest stack on grid points
  // (invisible), which keeps the dots large enough to read as dots.
  const target = Math.round(N * 0.55);
  const lattice = (sp) => {
    const cells = [];
    const dy = (sp * Math.sqrt(3)) / 2;
    for (let r = 0, y = minY; y <= maxY; r++, y += dy) {
      for (let x = minX + (r % 2) * (sp / 2); x <= maxX; x += sp) {
        const xi = Math.round(x), yi = Math.round(y);
        if (xi < w && yi < h && isFg((yi * w + xi) * 4)) cells.push([x, y, xi, yi]);
      }
    }
    return cells;
  };
  let spacing = Math.sqrt((2 * area) / (Math.sqrt(3) * target));
  let grid = lattice(spacing);
  spacing *= Math.sqrt(grid.length / target);
  grid = lattice(spacing);
  if (grid.length > N) grid.length = N;

  const pts = new Float32Array(N * 3);
  const shade = new Float32Array(N);
  const color = new Float32Array(N * 3);
  const sc = 3.0 / h;
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const rand = mulberry32(7);
  const n = Math.max(1, grid.length);
  for (let k = 0; k < N; k++) {
    const [x, y, xi, yi] = grid[k < n ? k : (rand() * n) | 0] || [cx, cy, cx | 0, cy | 0];
    const i = (yi * w + xi) * 4;
    pts[k * 3] = (x - cx) * sc;
    pts[k * 3 + 1] = -(y - cy) * sc;
    pts[k * 3 + 2] = relief.at(xi, yi) * sc;
    const rgb = colorAt(i);
    color.set(rgb, k * 3);
    const lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
    shade[k] = 0.5 + 0.5 * (1 - lum);
  }
  // Shuffle, so particles don't arrive in grid order when morphing.
  for (let a = N - 1; a > 0; a--) {
    const b = (rand() * (a + 1)) | 0;
    for (let c = 0; c < 3; c++) {
      let t = pts[a * 3 + c]; pts[a * 3 + c] = pts[b * 3 + c]; pts[b * 3 + c] = t;
      t = color[a * 3 + c]; color[a * 3 + c] = color[b * 3 + c]; color[b * 3 + c] = t;
    }
    const t = shade[a]; shade[a] = shade[b]; shade[b] = t;
  }
  pts.shade = shade;
  pts.color = color;
  // Printed in its own colours, not as a two-ink duotone (see Stage).
  pts.trueColor = true;
  return pts;
}

/* ---------- Text in any font ---------- */
export function textShape(str, font, N, { seed = 3, depth = 0.22 } = {}) {
  const [c, ctx] = makeCanvas(1200, 420);
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let size = 300;
  ctx.font = `${size}px ${font}`;
  while (ctx.measureText(str).width > 1100 && size > 40) {
    size -= 10;
    ctx.font = `${size}px ${font}`;
  }
  ctx.fillText(str, c.width / 2, c.height / 2);
  return sampleCanvas(ctx, c.width, c.height, N, { weightAt: alphaWeight, jitterZ: depth, seed });
}

/* ---------- A visitor's drawing from the hero pad ---------- */
// `canvas` holds dark strokes on a transparent background; the strokes are
// centred and fitted to the usual box, so a small doodle fills the figure.
export function drawingShape(canvas, N) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return sampleCanvas(ctx, canvas.width, canvas.height, N, { weightAt: alphaWeight, jitterZ: 0.3, seed: 41 });
}

/* ---------- A scanned record with OCR boxes (About) ---------- */
export function pageShape(N) {
  const [c, ctx] = makeCanvas(520, 640);
  const rand = mulberry32(11);
  ctx.strokeStyle = '#000';
  ctx.fillStyle = '#000';
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 30, 440, 580);
  // Header block and a seal
  ctx.fillRect(80, 70, 180, 22);
  ctx.beginPath();
  ctx.arc(400, 90, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(400, 90, 22, 0, Math.PI * 2);
  ctx.stroke();
  // Lines of "handwriting": runs of word blocks
  let y = 150;
  const boxes = [];
  while (y < 560) {
    let x = 80;
    const end = 440 - rand() * 90;
    while (x < end) {
      const ww = 18 + rand() * 46;
      ctx.fillRect(x, y, Math.min(ww, end - x), 9);
      if (rand() < 0.08) boxes.push([x - 5, y - 7, ww + 10, 23]);
      x += ww + 10;
    }
    y += 30;
  }
  // OCR bounding boxes, thinner
  ctx.lineWidth = 2;
  boxes.forEach(([bx, by, bw, bh]) => ctx.strokeRect(bx, by, bw, bh));
  return sampleCanvas(ctx, c.width, c.height, N, { weightAt: alphaWeight, jitterZ: 0.08, seed: 12 });
}

/* ---------- Document lab: the sample record, as particles ----------
   Draws each region from lib/lab.js and returns, on the result as
   `.regions`, every region's box in the shape's own space ([x0, y0, x1, y1],
   y up), so the stage can pin DOM detection boxes onto the dots. */
export function docShape(N, regions, fonts) {
  const W = 600;
  const H = 760;
  const [, ctx] = makeCanvas(W, H);
  ctx.strokeStyle = '#000';
  ctx.fillStyle = '#000';
  // page edge, header rule and ledger lines
  ctx.lineWidth = 5;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(50, 156);
  ctx.lineTo(550, 156);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  for (const y of [240, 300, 360, 420]) {
    ctx.beginPath();
    ctx.moveTo(56, y);
    ctx.lineTo(544, y);
    ctx.stroke();
  }

  const px = [];
  for (const r of regions) {
    if (r.text) {
      ctx.font = `${r.weight || 500} ${r.size}px ${fonts[r.lang]}`;
      ctx.textAlign = r.align || 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.direction = r.lang === 'ur' ? 'rtl' : 'ltr';
      ctx.fillText(r.text, r.x, r.y);
      const m = ctx.measureText(r.text);
      const left = r.align === 'right' ? r.x - m.width : r.x;
      const up = m.actualBoundingBoxAscent || r.size * 0.8;
      const down = m.actualBoundingBoxDescent || r.size * 0.25;
      px.push([left - 8, r.y - up - 8, left + m.width + 8, r.y + down + 8]);
    } else if (r.kind === 'seal') {
      const [bx, by, bw, bh] = r.box;
      const cx = bx + bw / 2;
      const cy = by + bh / 2;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, bw / 2 - 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, bw / 2 - 18, 0, Math.PI * 2);
      ctx.stroke();
      for (let a = 0; a < 24; a++) {
        const t = (a / 24) * Math.PI * 2;
        const r0 = bw / 2 - 16;
        const r1 = bw / 2 - 8;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(t) * r0, cy + Math.sin(t) * r0);
        ctx.lineTo(cx + Math.cos(t) * r1, cy + Math.sin(t) * r1);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.fill();
      px.push([bx, by, bx + bw, by + bh]);
    } else if (r.kind === 'signature') {
      const [bx, by, bw, bh] = r.box;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx + 10, by + bh * 0.62);
      ctx.bezierCurveTo(bx + 30, by + 8, bx + 52, by + 8, bx + 50, by + bh * 0.55);
      ctx.bezierCurveTo(bx + 48, by + bh * 0.9, bx + 80, by + 14, bx + 96, by + bh * 0.5);
      ctx.bezierCurveTo(bx + 108, by + bh * 0.78, bx + 128, by + 20, bx + 140, by + bh * 0.48);
      ctx.bezierCurveTo(bx + 150, by + bh * 0.7, bx + 164, by + bh * 0.4, bx + bw - 8, by + bh * 0.36);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + 4, by + bh - 10);
      ctx.lineTo(bx + bw - 4, by + bh - 10);
      ctx.stroke();
      px.push([bx, by, bx + bw, by + bh]);
    }
  }
  ctx.direction = 'ltr';

  // The page edge sets the bounding box sampleCanvas centres on.
  const s = 3.1 / (H - 48);
  const cx = W / 2;
  const cy = H / 2;
  const out = sampleCanvas(ctx, W, H, N, { weightAt: alphaWeight, jitterZ: 0.06, seed: 21, scale: s });
  out.regions = px.map(([x0, y0, x1, y1]) => [(x0 - cx) * s, -(y1 - cy) * s, (x1 - cx) * s, -(y0 - cy) * s]);
  return out;
}

/* ---------- About: a GPU chip (the hardware the OCR models run on) ---------- */
export function chipShape(N) {
  const [c, ctx] = makeCanvas(640, 640);
  ctx.strokeStyle = '#000';
  ctx.fillStyle = '#000';
  // package outline
  ctx.lineWidth = 10;
  ctx.strokeRect(130, 130, 380, 380);
  // pins on all four sides
  for (let k = 0; k < 9; k++) {
    const p = 160 + k * 40;
    ctx.fillRect(p - 7, 70, 14, 52);
    ctx.fillRect(p - 7, 518, 14, 52);
    ctx.fillRect(70, p - 7, 52, 14);
    ctx.fillRect(518, p - 7, 52, 14);
  }
  // the die, with a grid of cores
  ctx.lineWidth = 6;
  ctx.strokeRect(200, 200, 240, 240);
  ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) {
    const v = 200 + i * 60;
    ctx.beginPath();
    ctx.moveTo(v, 212);
    ctx.lineTo(v, 428);
    ctx.moveTo(212, v);
    ctx.lineTo(428, v);
    ctx.stroke();
  }
  // corner marker
  ctx.beginPath();
  ctx.arc(162, 162, 10, 0, Math.PI * 2);
  ctx.fill();
  return sampleCanvas(ctx, c.width, c.height, N, { weightAt: alphaWeight, jitterZ: 0.1, seed: 15 });
}

/* ---------- Kursi: a cinema hall of seats facing a curved screen ---------- */
export function seatsShape(N) {
  const [c, ctx] = makeCanvas(900, 600);
  ctx.fillStyle = '#000';
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(160, 120);
  ctx.quadraticCurveTo(450, 60, 740, 120);
  ctx.stroke();
  for (let r = 0; r < 8; r++) {
    const radius = 300 + r * 34;
    const count = 14 + r * 2;
    for (let i = 0; i < count; i++) {
      const a = Math.PI * (0.28 + (0.44 * i) / (count - 1));
      const x = 450 - Math.cos(a) * radius * 1.1;
      const yy = -110 + Math.sin(a) * radius;
      ctx.fillRect(x - 9, yy - 8, 18, 15);
    }
  }
  return sampleCanvas(ctx, c.width, c.height, N, { weightAt: alphaWeight, jitterZ: 0.1, seed: 21 });
}

/* ---------- TaskFlow: a classify → route → process pipeline ---------- */
/* ---------- Lab step figures, with one part "printed in red" ----------
   These are drawn in black, with the part that matters for the step drawn
   in pure red (#f00). Red pixels sample as colour [0,0,0], which the stage
   prints in the accent; the rest sample as [1,1,1], the page's dot colour.
   The red part is also sampled more densely so it reads at a glance. */
const isMark = (i, d) => d[i] > 150 && d[i + 1] < 90 && d[i + 3] > 40;
function markedSample(ctx, c, N, { seed, jitterZ = 0.12, base = 0.5 }) {
  return sampleCanvas(ctx, c.width, c.height, N, {
    weightAt: (i, d) => (d[i + 3] < 30 ? 0 : isMark(i, d) ? 1 : base),
    colorAt: (i, d) => (isMark(i, d) ? [0, 0, 0] : [1, 1, 1]),
    jitterZ,
    seed,
  });
}
const RED = '#f00';
const BLACK = '#000';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A small flat seat grid; the seat at [row, col] is printed red.
function seatGrid(ctx, x0, y0, rows, cols, cell, mark, { gapAt = -1 } = {}) {
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const x = x0 + k * cell + (gapAt >= 0 && k >= gapAt ? cell * 0.8 : 0);
      const y = y0 + r * cell;
      const on = mark && r === mark[0] && k === mark[1];
      ctx.fillStyle = on ? RED : BLACK;
      const s = on ? cell * 0.86 : cell * 0.62;
      const o = (cell - s) / 2;
      ctx.fillRect(x + o, y + o, s, s * 0.9);
    }
  }
}

// Kursi 1, "Pick a seat": the hall, F-12 in red, a pointer clicking it.
export function hallPickShape(N) {
  const [c, ctx] = makeCanvas(900, 640);
  ctx.strokeStyle = BLACK;
  ctx.lineWidth = 9;
  // The screen
  ctx.beginPath();
  ctx.moveTo(170, 90);
  ctx.quadraticCurveTo(450, 40, 730, 90);
  ctx.stroke();
  // Rows A..J, F-12 is row 5 (F), seat 11 counted from 0.
  seatGrid(ctx, 110, 170, 10, 18, 38, [5, 11], { gapAt: 9 });
  // A pointer arrow touching the red seat.
  const tx = 110 + 11 * 38 + 38 * 0.8 + 30, ty = 170 + 5 * 38 + 30;
  ctx.fillStyle = BLACK;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(tx + 10, ty + 78);
  ctx.lineTo(tx + 28, ty + 60);
  ctx.lineTo(tx + 50, ty + 98);
  ctx.lineTo(tx + 64, ty + 90);
  ctx.lineTo(tx + 42, ty + 52);
  ctx.lineTo(tx + 68, ty + 46);
  ctx.closePath();
  ctx.fill();
  return markedSample(ctx, c, N, { seed: 161, jitterZ: 0.1, base: 0.45 });
}

// Kursi 2, "Hold it": a padlock in red over the seat, a timer ring around it.
export function holdShape(N) {
  const [c, ctx] = makeCanvas(700, 640);
  // Timer ring, three quarters left
  ctx.strokeStyle = BLACK;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(350, 340, 250, -Math.PI / 2, Math.PI);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(350 + Math.cos(a) * 280, 340 + Math.sin(a) * 280);
    ctx.lineTo(350 + Math.cos(a) * 296, 340 + Math.sin(a) * 296);
    ctx.stroke();
  }
  // Padlock
  ctx.strokeStyle = RED;
  ctx.lineWidth = 30;
  ctx.beginPath();
  ctx.arc(350, 280, 80, Math.PI, 0);
  ctx.lineTo(430, 330);
  ctx.moveTo(270, 280);
  ctx.lineTo(270, 330);
  ctx.stroke();
  ctx.fillStyle = RED;
  roundRect(ctx, 225, 320, 250, 190, 22);
  ctx.fill();
  // Keyhole, cut out
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(350, 395, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(340, 400, 20, 60);
  ctx.globalCompositeOperation = 'source-over';
  return markedSample(ctx, c, N, { seed: 171, jitterZ: 0.14, base: 0.55 });
}

// Kursi 3, "Everyone sees it": one source fanning out to two viewers' halls,
// F-12 red in both.
export function syncShape(N) {
  const [c, ctx] = makeCanvas(1000, 620);
  // Redis node at the top, centre
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.arc(500, 110, 46, 0, Math.PI * 2);
  ctx.fill();
  // Dashed lines down to each hall
  ctx.strokeStyle = BLACK;
  ctx.lineWidth = 8;
  ctx.setLineDash([22, 16]);
  ctx.beginPath();
  ctx.moveTo(470, 150);
  ctx.lineTo(250, 290);
  ctx.moveTo(530, 150);
  ctx.lineTo(750, 290);
  ctx.stroke();
  ctx.setLineDash([]);
  // Two small halls with frames
  for (const x0 of [80, 580]) {
    ctx.strokeStyle = BLACK;
    ctx.lineWidth = 7;
    roundRect(ctx, x0, 300, 340, 260, 18);
    ctx.stroke();
    seatGrid(ctx, x0 + 30, 340, 6, 10, 28, [3, 7]);
  }
  return markedSample(ctx, c, N, { seed: 181, jitterZ: 0.1, base: 0.5 });
}

// Kursi 4, "Book it": a ticket stub, F-12 and a red check.
export function ticketShape(N) {
  const [c, ctx] = makeCanvas(1000, 520);
  ctx.strokeStyle = BLACK;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(80, 80);
  ctx.lineTo(920, 80);
  ctx.lineTo(920, 210);
  ctx.arc(920, 260, 50, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(920, 440);
  ctx.lineTo(80, 440);
  ctx.lineTo(80, 310);
  ctx.arc(80, 260, 50, Math.PI / 2, -Math.PI / 2, true);
  ctx.closePath();
  ctx.stroke();
  // Perforation
  ctx.setLineDash([14, 14]);
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(680, 100);
  ctx.lineTo(680, 420);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = BLACK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = "700 190px 'Archivo', 'Segoe UI', sans-serif";
  ctx.fillText('F-12', 380, 270);
  // Check mark in red on the stub
  ctx.strokeStyle = RED;
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(735, 265);
  ctx.lineTo(785, 320);
  ctx.lineTo(870, 195);
  ctx.stroke();
  return markedSample(ctx, c, N, { seed: 191, jitterZ: 0.12, base: 0.5 });
}

// SwiftMart 1, "Browse": a grid of product cards from the API.
export function productGridShape(N) {
  const [c, ctx] = makeCanvas(900, 640);
  ctx.lineWidth = 8;
  for (let r = 0; r < 2; r++) {
    for (let k = 0; k < 3; k++) {
      const x = 70 + k * 260, y = 50 + r * 290;
      ctx.strokeStyle = BLACK;
      roundRect(ctx, x, y, 230, 260, 16);
      ctx.stroke();
      // Image block, title and price lines
      ctx.fillStyle = BLACK;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x + 24, y + 24, 182, 120);
      ctx.globalAlpha = 1;
      ctx.fillRect(x + 24, y + 166, 150, 16);
      ctx.fillRect(x + 24, y + 198, 80, 16);
    }
  }
  return markedSample(ctx, c, N, { seed: 201, jitterZ: 0.1, base: 0.6 });
}

// SwiftMart 2, "Add to cart": a cart with a red "+1" landing in it.
export function cartAddShape(N) {
  const [c, ctx] = makeCanvas(800, 620);
  ctx.strokeStyle = BLACK;
  ctx.lineWidth = 16;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(70, 170);
  ctx.lineTo(160, 170);
  ctx.lineTo(240, 470);
  ctx.lineTo(620, 470);
  ctx.lineTo(680, 250);
  ctx.lineTo(190, 250);
  ctx.stroke();
  ctx.fillStyle = BLACK;
  for (const x of [280, 580]) {
    ctx.beginPath();
    ctx.arc(x, 540, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  // A product dropping in, and the +1
  ctx.fillStyle = RED;
  roundRect(ctx, 360, 130, 130, 130, 14);
  ctx.fill();
  ctx.font = "700 150px 'Archivo', 'Segoe UI', sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('+1', 620, 110);
  return markedSample(ctx, c, N, { seed: 211, jitterZ: 0.12, base: 0.5 });
}

// SwiftMart 3, "Same state everywhere": one store, read by the header badge
// and the cart page, both showing the same red 1.
export function storeSyncShape(N) {
  const [c, ctx] = makeCanvas(1000, 620);
  ctx.strokeStyle = BLACK;
  ctx.fillStyle = BLACK;
  ctx.lineWidth = 9;
  // The store: a stacked cylinder, centre bottom
  const cx = 500, top = 380;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(cx, top + i * 55, 120, 32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - 120, top);
  ctx.lineTo(cx - 120, top + 110);
  ctx.moveTo(cx + 120, top);
  ctx.lineTo(cx + 120, top + 110);
  ctx.stroke();
  // Lines up to the two views
  ctx.beginPath();
  ctx.moveTo(cx - 80, top - 20);
  ctx.lineTo(260, 250);
  ctx.moveTo(cx + 80, top - 20);
  ctx.lineTo(740, 250);
  ctx.stroke();
  // Two views: a header with a badge, and a cart page
  for (const x0 of [80, 560]) {
    roundRect(ctx, x0, 60, 360, 190, 16);
    ctx.stroke();
    ctx.fillRect(x0 + 24, 90, 150, 18);
    ctx.fillRect(x0 + 24, 130, 220, 12);
    ctx.fillRect(x0 + 24, 160, 180, 12);
    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.arc(x0 + 300, 120, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = BLACK;
  }
  // The badge numbers, cut out of the red dots
  ctx.globalCompositeOperation = 'destination-out';
  ctx.font = "700 64px 'Archivo', 'Segoe UI', sans-serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const x0 of [80, 560]) ctx.fillText('1', x0 + 300, 124);
  ctx.globalCompositeOperation = 'source-over';
  return markedSample(ctx, c, N, { seed: 221, jitterZ: 0.1, base: 0.5 });
}

export function graphShape(N) {
  const [c, ctx] = makeCanvas(900, 560);
  ctx.strokeStyle = '#000';
  ctx.fillStyle = '#000';
  ctx.lineWidth = 5;
  const cols = [[280], [140, 280, 420], [90, 200, 310, 420], [280]];
  const xs = [110, 340, 570, 790];
  const nodes = cols.map((ys, ci) => ys.map((yy) => [xs[ci], yy]));
  for (let ci = 0; ci < nodes.length - 1; ci++) {
    nodes[ci].forEach(([x1, y1]) =>
      nodes[ci + 1].forEach(([x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.bezierCurveTo((x1 + x2) / 2, y1, (x1 + x2) / 2, y2, x2, y2);
        ctx.stroke();
      })
    );
  }
  nodes.flat().forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();
  });
  return sampleCanvas(ctx, c.width, c.height, N, { weightAt: alphaWeight, jitterZ: 0.14, seed: 31 });
}

/* ---------- Trading bot: candlesticks over a price line ---------- */
export function candlesShape(N) {
  const [c, ctx] = makeCanvas(900, 560);
  const rand = mulberry32(41);
  ctx.fillStyle = '#000';
  ctx.strokeStyle = '#000';
  let price = 300;
  const pts = [];
  for (let i = 0; i < 18; i++) {
    const x = 60 + i * 46;
    const open = price;
    price += (rand() - 0.42) * 70;
    price = Math.max(110, Math.min(470, price));
    const close = price;
    const hi = Math.min(open, close) - 15 - rand() * 30;
    const lo = Math.max(open, close) + 15 + rand() * 30;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, hi);
    ctx.lineTo(x, lo);
    ctx.stroke();
    const top = Math.min(open, close);
    const bh = Math.max(6, Math.abs(open - close));
    if (close < open) ctx.fillRect(x - 13, top, 26, bh);
    else {
      ctx.lineWidth = 4;
      ctx.strokeRect(x - 12, top, 24, bh);
    }
    pts.push([x, close]);
  }
  ctx.lineWidth = 2;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - 40) : ctx.moveTo(x, y - 40)));
  ctx.stroke();
  return sampleCanvas(ctx, c.width, c.height, N, { weightAt: alphaWeight, jitterZ: 0.12, seed: 42 });
}

/* ---------- SwiftMart: a shopping bag ---------- */
export function bagShape(N) {
  const [c, ctx] = makeCanvas(600, 620);
  ctx.strokeStyle = '#000';
  ctx.fillStyle = '#000';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(130, 210);
  ctx.lineTo(470, 210);
  ctx.lineTo(505, 570);
  ctx.lineTo(95, 570);
  ctx.closePath();
  ctx.stroke();
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(300, 210, 95, Math.PI, 0);
  ctx.stroke();
  ctx.font = 'bold 150px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('₹', 300, 460);
  return sampleCanvas(ctx, c.width, c.height, N, { weightAt: alphaWeight, jitterZ: 0.16, seed: 51 });
}

/* ---------- Skills: one true-3D object per category ----------
   Built from weighted "parts" (edges, surfaces, dots) sampled directly in 3D,
   all fitting inside a radius of about 1.2 so the orbiting labels clear them.
   Each part is [weight, (rand) => [x, y, z]]. */
function buildParts(N, seed, parts) {
  const out = new Float32Array(N * 3);
  const rand = mulberry32(seed);
  let total = 0;
  for (const [w] of parts) total += w;
  for (let i = 0; i < N; i++) {
    let r = rand() * total;
    let part = parts[parts.length - 1];
    for (const p of parts) {
      r -= p[0];
      if (r <= 0) {
        part = p;
        break;
      }
    }
    const [x, y, z] = part[1](rand);
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  }
  return out;
}

const jit = (rand, a) => (rand() - 0.5) * a;
const unitVec = (rand) => {
  const u = rand() * 2 - 1;
  const t = rand() * Math.PI * 2;
  const s = Math.sqrt(1 - u * u);
  return [s * Math.cos(t), s * Math.sin(t), u];
};
// A point on a line segment, slightly thickened.
const segment = (a, b, th = 0.02) => (rand) => {
  const t = rand();
  return [
    a[0] + (b[0] - a[0]) * t + jit(rand, th),
    a[1] + (b[1] - a[1]) * t + jit(rand, th),
    a[2] + (b[2] - a[2]) * t + jit(rand, th),
  ];
};
// Outline of an axis-aligned rectangle facing the viewer (plane z).
const rectEdge = (x, y, w, h, z, th = 0.018) => (rand) => {
  const per = 2 * (w + h);
  let d = rand() * per;
  let px, py;
  if (d < w) [px, py] = [x + d, y];
  else if ((d -= w) < h) [px, py] = [x + w, y + d];
  else if ((d -= h) < w) [px, py] = [x + w - d, y + h];
  else [px, py] = [x, y + h - (d - w)];
  return [px + jit(rand, th), py + jit(rand, th), z + jit(rand, th)];
};
const rectFill = (x, y, w, h, z, th = 0.02) => (rand) => [x + rand() * w, y + rand() * h, z + jit(rand, th)];
const ball = (c, r) => (rand) => {
  const [ux, uy, uz] = unitVec(rand);
  return [c[0] + ux * r, c[1] + uy * r, c[2] + uz * r];
};

/* Languages: a (2,3) torus knot, code that loops back on itself. */
export function knotShape(N) {
  return buildParts(N, 91, [
    [
      1,
      (rand) => {
        const t = rand() * Math.PI * 2;
        const r = Math.cos(3 * t) + 2;
        const [ux, uy, uz] = unitVec(rand);
        const tube = 0.13;
        return [
          0.37 * r * Math.cos(2 * t) + ux * tube,
          0.37 * r * Math.sin(2 * t) + uy * tube,
          -0.37 * Math.sin(3 * t) * 1.4 + uz * tube,
        ];
      },
    ],
  ]);
}

/* Frontend: an exploded view of a UI, three panels stacked in depth. */
export function layersShape(N) {
  const W = 1.9, H = 1.25;
  const panel = (dx, dy, z) => [dx - W / 2, dy - H / 2, z];
  const [bx, by, bz] = panel(-0.32, 0.22, -0.55); // back: a list
  const [mx, my, mz] = panel(0, 0, 0); // middle: hero + sidebar
  const [fx, fy, fz] = panel(0.32, -0.22, 0.55); // front: cards
  const parts = [
    [3, rectEdge(bx, by, W, H, bz)],
    [3, rectEdge(mx, my, W, H, mz)],
    [3.4, rectEdge(fx, fy, W, H, fz)],
    // title bar + window dots on the front panel
    [0.9, segment([fx, fy + H - 0.2, fz], [fx + W, fy + H - 0.2, fz])],
    ...[0, 1, 2].map((k) => [0.35, ball([fx + 0.14 + k * 0.12, fy + H - 0.1, fz], 0.035)]),
    // front: a 3 x 2 grid of cards
    ...[0, 1, 2].flatMap((cx) =>
      [0, 1].map((cy) => [0.9, rectEdge(fx + 0.12 + cx * 0.58, fy + 0.12 + cy * 0.46, 0.5, 0.38, fz)])
    ),
    // middle: hero block and a sidebar
    [2.2, rectFill(mx + 0.5, my + 0.62, 1.25, 0.42, mz)],
    [1.2, rectFill(mx + 0.12, my + 0.12, 0.26, H - 0.24, mz)],
    // back: list rows
    ...[0, 1, 2, 3, 4].map((k) => [0.7, segment([bx + 0.15, by + 0.2 + k * 0.2, bz], [bx + W - 0.3 - (k % 2) * 0.4, by + 0.2 + k * 0.2, bz], 0.03)]),
  ];
  return buildParts(N, 92, parts);
}

/* Backend & systems: a rack of three server units with status lights. */
export function rackShape(N) {
  const W = 1.8, U = 0.5, D = 1.0, gap = 0.12;
  const parts = [];
  for (let u = 0; u < 3; u++) {
    const y0 = -((3 * U + 2 * gap) / 2) + u * (U + gap);
    const x0 = -W / 2, z0 = -D / 2;
    const c = [
      [x0, y0, z0], [x0 + W, y0, z0], [x0 + W, y0 + U, z0], [x0, y0 + U, z0],
      [x0, y0, z0 + D], [x0 + W, y0, z0 + D], [x0 + W, y0 + U, z0 + D], [x0, y0 + U, z0 + D],
    ];
    const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
    edges.forEach(([a, b]) => {
      const len = Math.hypot(c[b][0] - c[a][0], c[b][1] - c[a][1], c[b][2] - c[a][2]);
      parts.push([len, segment(c[a], c[b], 0.022)]);
    });
    const fz = z0 + D; // front face, toward the viewer
    // drive slots
    for (let s = 0; s < 4; s++) parts.push([0.35, segment([x0 + 0.15 + s * 0.3, y0 + U / 2, fz], [x0 + 0.38 + s * 0.3, y0 + U / 2, fz], 0.05)]);
    // status lights
    for (let l = 0; l < 3; l++) parts.push([0.22, ball([x0 + W - 0.42 + l * 0.12, y0 + U / 2, fz], 0.035)]);
    // a faint top surface so each unit reads as a solid
    parts.push([0.9, (rand) => [x0 + rand() * W, y0 + U + jit(rand, 0.01), z0 + rand() * D]]);
  }
  return buildParts(N, 93, parts);
}

/* Databases & storage: the classic stack of three cylinders. */
export function databaseShape(N) {
  const R = 0.82, H = 0.42, gap = 0.1;
  const parts = [];
  for (let k = 0; k < 3; k++) {
    const y0 = -((3 * H + 2 * gap) / 2) + k * (H + gap);
    const rim = (y, w) => [w, (rand) => {
      const a = rand() * Math.PI * 2;
      return [Math.cos(a) * R + jit(rand, 0.02), y + jit(rand, 0.02), Math.sin(a) * R + jit(rand, 0.02)];
    }];
    parts.push(rim(y0, 2.2), rim(y0 + H, 2.2));
    // side wall, lighter
    parts.push([1.6, (rand) => {
      const a = rand() * Math.PI * 2;
      return [Math.cos(a) * R, y0 + rand() * H, Math.sin(a) * R];
    }]);
    // top cap of the stack
    if (k === 2) {
      parts.push([1.4, (rand) => {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * R;
        return [Math.cos(a) * r, y0 + H, Math.sin(a) * r];
      }]);
    }
  }
  return buildParts(N, 94, parts);
}

/* AI, OCR & LLMs: a small neural network in 3D. */
export function neuralShape(N) {
  const layers = [4, 7, 7, 3];
  const xs = [-1.15, -0.4, 0.4, 1.15];
  const rings = [0.55, 0.85, 0.85, 0.42];
  const nodes = layers.map((n, li) =>
    Array.from({ length: n }, (_, k) => {
      const a = (k / n) * Math.PI * 2 + li * 0.4;
      return [xs[li], Math.cos(a) * rings[li], Math.sin(a) * rings[li]];
    })
  );
  const parts = [];
  nodes.flat().forEach((c) => parts.push([1.1, ball(c, 0.09)]));
  for (let li = 0; li < nodes.length - 1; li++) {
    nodes[li].forEach((a) => nodes[li + 1].forEach((b) => parts.push([0.32, segment(a, b, 0.012)])));
  }
  return buildParts(N, 95, parts);
}

/* Cloud, DevOps & testing: a cloud ringed by a CI/CD loop. */
export function cloudShape(N) {
  const puffs = [
    [[-0.58, -0.12, 0], 0.46],
    [[0, 0.18, 0], 0.62],
    [[0.6, -0.08, 0], 0.48],
    [[0.24, -0.3, 0.12], 0.42],
    [[-0.22, -0.32, -0.1], 0.42],
  ];
  const inside = (p, skip) =>
    puffs.some(([c, r], j) => j !== skip && (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2 < r * r * 0.98);
  const surface = (rand) => {
    // a point on the union's outer surface (rejecting buried patches)
    for (let tries = 0; tries < 30; tries++) {
      const j = (rand() * puffs.length) | 0;
      const [c, r] = puffs[j];
      const [ux, uy, uz] = unitVec(rand);
      const p = [c[0] + ux * r, c[1] + uy * r * 0.82, c[2] + uz * r * 0.9];
      if (!inside(p, j)) return p;
    }
    return [0, 0.8, 0];
  };
  const tilt = 0.42;
  const loop = (rand) => {
    const a = rand() * Math.PI * 2;
    const R = 1.22;
    const x = Math.cos(a) * R + jit(rand, 0.03);
    const z = Math.sin(a) * R + jit(rand, 0.03);
    const y = -0.05 + jit(rand, 0.03);
    return [x, y * Math.cos(tilt) - z * Math.sin(tilt), y * Math.sin(tilt) + z * Math.cos(tilt)];
  };
  // little "build" packets riding the loop
  const packets = Array.from({ length: 5 }, (_, k) => {
    const a = (k / 5) * Math.PI * 2 + 0.3;
    const x = Math.cos(a) * 1.22, z = Math.sin(a) * 1.22, y = -0.05;
    return [0.35, ball([x, y * Math.cos(tilt) - z * Math.sin(tilt), y * Math.sin(tilt) + z * Math.cos(tilt)], 0.06)];
  });
  return buildParts(N, 96, [[6, surface], [2.2, loop], ...packets]);
}

/* ---------- Scatter: a field of dust the camera flies through ---------- */
export function scatterShape(N) {
  const out = new Float32Array(N * 3);
  const rand = mulberry32(71);
  for (let i = 0; i < N; i++) {
    out[i * 3] = (rand() - 0.5) * 14;
    out[i * 3 + 1] = (rand() - 0.5) * 9;
    out[i * 3 + 2] = (rand() - 0.5) * 12;
  }
  // Loose dust between figures: small and faint, so on white paper it reads
  // as a light speckle rather than dirt.
  out.shade = new Float32Array(N).fill(0.18);
  return out;
}

/* ---------- Contact: giant brackets framing the headline ---------- */
export function bracketsShape(N) {
  const [c, ctx] = makeCanvas(1200, 600);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  const bracket = (x, dir) => {
    ctx.beginPath();
    ctx.moveTo(x + dir * 120, 60);
    ctx.lineTo(x + dir * 20, 60);
    ctx.quadraticCurveTo(x, 60, x, 100);
    ctx.lineTo(x, 500);
    ctx.quadraticCurveTo(x, 540, x + dir * 20, 540);
    ctx.lineTo(x + dir * 120, 540);
    ctx.stroke();
  };
  bracket(80, 1);
  bracket(1120, -1);
  return sampleCanvas(ctx, c.width, c.height, N, {
    weightAt: alphaWeight,
    jitterZ: 0.3,
    seed: 81,
    scale: 6.4 / 1040,
  });
}
