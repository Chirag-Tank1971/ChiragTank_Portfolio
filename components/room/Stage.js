/* eslint-disable react-hooks/immutability, react-hooks/purity --
   React Three Fiber renders imperatively: Three.js objects (camera, uniforms,
   buffers) are created once and mutated every frame inside useFrame, which
   these React Compiler rules flag by design. */
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { roomStore, skillLabels, labBoxes } from '../../lib/roomStore';
import { LAB_REGIONS, LAB_FONTS } from '../../lib/lab';
import { NAME_GLYPHS, NAME_WIDTH, NAME_CAP } from '../../lib/nameGlyphs';
import { DEFAULT_PALETTE, paletteOf } from '../../lib/palette';
import { sfx } from '../../lib/sfx';
import {
  portraitShape,
  textShape,
  pageShape,
  chipShape,
  seatsShape,
  hallPickShape,
  holdShape,
  syncShape,
  ticketShape,
  productGridShape,
  cartAddShape,
  storeSyncShape,
  graphShape,
  candlesShape,
  bagShape,
  knotShape,
  layersShape,
  rackShape,
  databaseShape,
  neuralShape,
  cloudShape,
  scatterShape,
  bracketsShape,
  docShape,
  drawingShape,
} from '../../lib/shapes';

/* --------------------------------------------------------------------------
   Colours: one palette per tone (lib/palette.js), converted to THREE colours
   once and cached. Everything in the scene eases toward the active one.
   -------------------------------------------------------------------------- */
const PAL_CACHE = {};
function pal(key) {
  if (!PAL_CACHE[key]) {
    const p = paletteOf(key);
    const bg = new THREE.Color(p.bg);
    const dot = new THREE.Color(p.dot);
    PAL_CACHE[key] = {
      bg,
      a: new THREE.Color(p.a),
      dot,
      // corridor lines: a faint step from the background toward the dots
      line: bg.clone().lerp(dot, p.tone === 'stamp' ? 0.22 : 0.13),
    };
  }
  return PAL_CACHE[key];
}
const START = pal(DEFAULT_PALETTE);

/* Where the particle object sits for each shape: x, y, scale (desktop). */
const LAYOUT = {
  portrait: [1.75, 0.02, 1.1],
  scatter: [0, 0, 1],
  // About loop: record → scripts → GPU chip → code
  a0: [1.9, 0, 0.95],
  a1: [1.9, 0.1, 0.68],
  a2: [1.9, 0, 0.9],
  a3: [1.9, 0.1, 0.72],
  // Skills: one object per category, centred inside the orbiting labels.
  s0: [0, -0.05, 0.95],
  s1: [0, -0.05, 0.92],
  s2: [0, -0.05, 0.95],
  s3: [0, -0.05, 0.98],
  s4: [0, -0.05, 0.95],
  s5: [0, -0.05, 0.92],
  j0: [1.9, 0.1, 0.85],
  j1: [1.9, 0.1, 0.85],
  j2: [1.9, 0.1, 0.85],
  j3: [1.9, 0.1, 0.85],
  j4: [1.9, 0.1, 0.85],
  // Projects alternate sides: the particles sit opposite the card
  // (card left on p0/p2, right on p1/p3) and cross over on each change.
  p0: [1.85, 0.05, 0.74],
  p1: [-1.85, 0.05, 0.74],
  p2: [1.85, 0.05, 0.74],
  p3: [-1.85, 0.05, 0.72],
  // Case-study pages: the project's object, always opposite the title (right).
  c0: [1.85, 0.05, 0.8],
  c1: [1.85, 0.05, 0.8],
  c2: [1.85, 0.05, 0.8],
  c3: [1.85, 0.05, 0.78],
  // Document lab: the sample page, then the record it becomes.
  d0: [1.75, 0, 1],
  d3: [1.75, 0.05, 0.66],
  // TaskFlow lab: request → cache → Gemini → routing
  t0: [1.75, 0.05, 0.62],
  t1: [1.75, 0, 0.9],
  t2: [1.75, 0, 0.92],
  t3: [1.75, 0.05, 0.8],
  // Kursi lab: pick → hold → sync → booked ticket
  k0: [1.75, 0.05, 0.85],
  k1: [1.75, 0, 0.8],
  k2: [1.75, 0.05, 0.85],
  k3: [1.75, 0.05, 0.78],
  // SwiftMart lab: product grid → cart → one shared store
  m0: [1.75, 0.12, 0.8],
  m1: [1.75, 0.05, 0.82],
  m2: [1.75, 0.05, 0.85],
  brackets: [0, 0.15, 1],
};
const NO_PEDESTAL = new Set(['scatter', 'brackets', 's0', 's1', 's2', 's3', 's4', 's5']);
const SPINS = /^s\d$/; // shapes that turn slowly on their own

const ABOUT_CYCLE = ['a0', 'a1', 'a2', 'a3'];
const ABOUT_STEP = 2; // seconds per figure
// Shapes drawn from web fonts: generated only once the fonts have loaded.
const TEXT_SHAPES = new Set(['j0', 'j1', 'j2', 'j3', 'j4', 'a1', 'a3', 'd0', 'd3', 't0', 'k3', 'm1', 'm2']);
// OCR lab stages 1-3 all show the same page; only the boxes over it change.
// Every other lab step has a figure of its own.
const SAME_AS = { d1: 'd0', d2: 'd0' };

const GLYPH_FONT = "700 300px 'Archivo', 'Noto Serif Devanagari', 'Segoe UI', sans-serif";
const GENERATORS = {
  scatter: (N) => scatterShape(N),
  a0: (N) => pageShape(N),
  a1: (N) => textShape('क ک', "600 300px 'Noto Serif Devanagari', 'Noto Nastaliq Urdu', 'Segoe UI', serif", N, { seed: 111 }),
  a2: (N) => chipShape(N),
  a3: (N) => textShape('</>', "700 300px 'JetBrains Mono', monospace", N, { seed: 113 }),
  s0: (N) => knotShape(N),
  s1: (N) => layersShape(N),
  s2: (N) => rackShape(N),
  s3: (N) => databaseShape(N),
  s4: (N) => neuralShape(N),
  s5: (N) => cloudShape(N),
  j0: (N) => textShape('क ک', "600 300px 'Noto Serif Devanagari', 'Noto Nastaliq Urdu', 'Segoe UI', serif", N, { seed: 101 }),
  j1: (N) => textShape('</>', "700 300px 'JetBrains Mono', monospace", N, { seed: 102 }),
  j2: (N) => textShape('C#', GLYPH_FONT, N, { seed: 103 }),
  j3: (N) => textShape('MCA', GLYPH_FONT, N, { seed: 104 }),
  j4: (N) => textShape('BCA', GLYPH_FONT, N, { seed: 105 }),
  p0: (N) => seatsShape(N),
  p1: (N) => graphShape(N),
  p2: (N) => candlesShape(N),
  p3: (N) => bagShape(N),
  c0: (N) => seatsShape(N),
  c1: (N) => graphShape(N),
  c2: (N) => candlesShape(N),
  c3: (N) => bagShape(N),
  d0: (N) => docShape(N, LAB_REGIONS, LAB_FONTS),
  d3: (N) => textShape('{ }', "700 300px 'JetBrains Mono', monospace", N, { seed: 131 }),
  t0: (N) => textShape('POST', "700 300px 'JetBrains Mono', monospace", N, { seed: 141 }),
  t1: (N) => databaseShape(N),
  t2: (N) => neuralShape(N),
  t3: (N) => graphShape(N),
  k0: (N) => hallPickShape(N),
  k1: (N) => holdShape(N),
  k2: (N) => syncShape(N),
  k3: (N) => ticketShape(N),
  m0: (N) => productGridShape(N),
  m1: (N) => cartAddShape(N),
  m2: (N) => storeSyncShape(N),
  brackets: (N) => bracketsShape(N),
};

/* --------------------------------------------------------------------------
   Particle shaders. Each particle eases from aFrom to aTo with its own small
   delay, swirls a little mid-flight, breathes when idle, and lights up when
   the scan beam passes over it.
   -------------------------------------------------------------------------- */
const vertex = /* glsl */ `
  attribute vec3 aTo;
  attribute vec3 aRand;
  attribute vec2 aShade; // brightness: x = from, y = to
  attribute vec4 aColA;  // photo colour (rgb) + how much of it to use (a): from
  attribute vec4 aColB;  // ... and to
  varying vec3 vColor;
  varying float vColorAmt;
  uniform float uMix;
  uniform float uTime;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uViewScale; // viewport height / 900: dots grow with the figure
  uniform float uScanY;
  uniform float uScanOn;
  varying float vScan;
  varying float vAlpha;
  varying float vGlow;
  varying float vPick; // per-dot random, picks the dots printed in the accent

  // Pointer interaction, all in screen space (NDC, x corrected by aspect).
  uniform vec2 uMouse;
  uniform float uAspect;
  uniform float uHover;  // 0..1, pointer is over the page
  uniform float uPress;  // 0..1, button held
  uniform float uStir;   // 0..1, pointer speed
  uniform vec3 uRipples[3]; // x, y (NDC), age in seconds

  void main() {
    float m = clamp(uMix * 1.5 - aRand.x * 0.5, 0.0, 1.0);
    m = m * m * (3.0 - 2.0 * m);
    vec3 p = mix(position, aTo, m);

    // Mid-flight swirl, zero at both ends.
    float t = sin(m * 3.14159);
    p += vec3(
      sin(aRand.y * 40.0 + uTime * 1.3),
      cos(aRand.z * 40.0 + uTime * 1.1),
      sin(aRand.x * 40.0 + uTime)
    ) * t * 0.55;

    // Idle breathing (barely any for the photo: its halftone grid must stay
    // even, or gaps open between the dots).
    float still = 1.0 - 0.85 * clamp(mix(aColA.a, aColB.a, m) - 1.0, 0.0, 1.0);
    p += vec3(sin(uTime * 0.7 + aRand.z * 12.0), cos(uTime * 0.6 + aRand.y * 12.0), 0.0) * 0.008 * still;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);

    // ---- pointer: a lens that pushes dots aside, plus click shockwaves ----
    vec4 clip0 = projectionMatrix * mv;
    vec2 ndc = clip0.xy / clip0.w;
    vec2 dv = ndc - uMouse;
    dv.x *= uAspect;
    float dist = length(dv);
    vec2 dir = dist > 1e-4 ? dv / dist : vec2(0.0);
    float R = 0.15 + uPress * 0.17 + uStir * 0.06;
    float f = clamp(1.0 - dist / R, 0.0, 1.0);
    f = f * f * uHover;
    // world units per NDC unit at this depth (fov 40 -> tan(20deg) = 0.364)
    float unit = -mv.z * 0.364;
    float push = f * (0.045 + uStir * 0.12 + uPress * 0.38);
    // per-dot variation so the lens edge looks loose rather than a hard circle
    push *= 0.7 + aRand.y * 0.6;
    mv.xy += dir * push * unit;
    mv.z += f * uPress * (aRand.x - 0.3) * 1.6;
    float glow = f * (0.55 + uPress * 0.45);

    for (int k = 0; k < 3; k++) {
      vec3 rp = uRipples[k];
      if (rp.z > 2.5) continue;
      vec2 rv = ndc - rp.xy;
      rv.x *= uAspect;
      float rd = length(rv);
      float ring = smoothstep(0.09, 0.0, abs(rd - rp.z * 1.15)) * exp(-rp.z * 1.6);
      vec2 rdir = rd > 1e-4 ? rv / rd : vec2(0.0);
      mv.xy += rdir * ring * 0.12 * unit;
      mv.z += ring * (aRand.z - 0.5) * 0.4;
      glow += ring;
    }
    vGlow = clamp(glow, 0.0, 1.0);

    gl_Position = projectionMatrix * mv;

    float d = abs(p.y - uScanY);
    vScan = uScanOn * smoothstep(0.06, 0.0, d);
    vPick = aRand.z;

    float shade = mix(aShade.x, aShade.y, m);
    vec4 col = mix(aColA, aColB, m);
    vColor = col.rgb;
    vColorAmt = col.a;
    // True-colour figures (the photo) are a halftone: opaque dots on a regular
    // grid, no random size, darker areas slightly bigger (shade).
    float trueAmt = clamp(col.a - 1.0, 0.0, 1.0);
    float jitter = mix(0.55 + aRand.y * 0.6, 0.85, trueAmt);
    float size = uSize * jitter * (0.6 + shade * 0.55) * (1.0 + vScan * 1.4) * (1.0 + vGlow * 0.9);
    size *= 1.0 + trueAmt * 1.2;
    gl_PointSize = size * uPixelRatio * uViewScale * (7.0 / -mv.z);
    vAlpha = min(1.0, (0.6 + aRand.z * 0.4) * (0.15 + shade * 0.85) + vGlow * 0.4);
    vAlpha = mix(vAlpha, 1.0, trueAmt * 0.85);
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uColor;  // main dot colour
  uniform vec3 uAccent; // seal red (ink on the red sections)
  varying float vScan;
  varying float vAlpha;
  varying vec3 vColor;
  varying float vColorAmt;
  varying float vGlow;
  varying float vPick;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    // Soft-edged ink dots; the photo's dots are crisper so they tile into a
    // clear image instead of a haze.
    float edge = mix(0.2, 0.42, clamp(vColorAmt - 1.0, 0.0, 1.0));
    float a = smoothstep(0.5, edge, r) * vAlpha;
    // Two-colour print: about one dot in six is in the accent.
    vec3 base = mix(uColor, uAccent, step(0.84, vPick));
    // Shapes with per-dot colour. vColorAmt 0..1 blends in a duotone (dark
    // pixels in the accent, light ones in the main colour: the marked lab
    // figures); 1..2 blends on to the colours themselves (the portrait photo).
    float lum = dot(vColor, vec3(0.299, 0.587, 0.114));
    vec3 duo = mix(uAccent, uColor, smoothstep(0.55, 0.92, lum));
    base = mix(base, duo, min(vColorAmt, 1.0));
    base = mix(base, vColor, clamp(vColorAmt - 1.0, 0.0, 1.0));
    // Touched dots and the scan beam turn to the accent.
    base = mix(base, uAccent, vGlow * 0.75);
    gl_FragColor = vec4(mix(base, uAccent, vScan), a);
  }
`;

function blendInto(target, from, to, rand, mix, shade, colA, colB) {
  // Mirrors the easing in the vertex shader (without the swirl), so a morph
  // can be interrupted halfway and restart from where the particles are.
  // `shade` is the interleaved [from, to] brightness; it is rebased the same way.
  const n = target.length / 3;
  for (let i = 0; i < n; i++) {
    let m = Math.min(1, Math.max(0, mix * 1.5 - rand[i * 3] * 0.5));
    m = m * m * (3 - 2 * m);
    for (let k = 0; k < 3; k++) {
      const j = i * 3 + k;
      target[j] = from[j] + (to[j] - from[j]) * m;
    }
    shade[i * 2] = shade[i * 2] + (shade[i * 2 + 1] - shade[i * 2]) * m;
    for (let k = 0; k < 4; k++) {
      const j = i * 4 + k;
      colA[j] = colA[j] + (colB[j] - colA[j]) * m;
    }
  }
}

function useShapeCache(N) {
  return useMemo(() => {
    const cache = new Map();
    let portraitReady = false;
    let fontsReady = false;

    const img = new Image();
    img.src = '/assets/png/me.png';
    img.onload = () => {
      cache.set('portrait', portraitShape(img, N));
      portraitReady = true;
    };

    const fontLoads = [
      "700 100px 'Archivo'",
      "700 100px 'JetBrains Mono'",
      "600 100px 'Noto Serif Devanagari'",
      "500 100px 'Noto Serif Devanagari'",
      "500 100px 'Noto Naskh Arabic'",
    ].map((f) => document.fonts.load(f).catch(() => null));
    Promise.all(fontLoads)
      .then(() => document.fonts.ready)
      .then(() => {
        fontsReady = true;
      });

    return {
      get(key) {
        if (cache.has(key)) return cache.get(key);
        if (key === 'portrait') return null;
        // A visitor's drawing from the hero pad (not cached: each one is new).
        if (key.startsWith('draw')) {
          const d = roomStore.get().drawing;
          return d ? drawingShape(d.canvas, N) : null;
        }
        if (TEXT_SHAPES.has(key) && !fontsReady) return null;
        const gen = GENERATORS[key];
        if (!gen) return null;
        const pts = gen(N);
        cache.set(key, pts);
        return pts;
      },
      isReady: () => portraitReady,
    };
  }, [N]);
}

/* --------------------------------------------------------------------------
   The name in solid 3D letters (Archivo, extruded), standing on the pedestal
   under the portrait. Built once from the outlines in lib/nameGlyphs.js.
   -------------------------------------------------------------------------- */
const NAME_SCALE = 2.9 / NAME_WIDTH; // the word spans ~2.9 units at scale 1

// Each letter is its own mesh, centred on its own middle so it can lift,
// turn and flip in place. x is the letter's centre along the word.
function useNameMark() {
  return useMemo(() => {
    const letters = NAME_GLYPHS.map((ops) => {
      const sp = new THREE.ShapePath();
      for (const o of ops) {
        if (o[0] === 'M') sp.moveTo(o[1], o[2]);
        else if (o[0] === 'L') sp.lineTo(o[1], o[2]);
        else if (o[0] === 'Q') sp.quadraticCurveTo(o[1], o[2], o[3], o[4]);
        else if (o[0] === 'C') sp.bezierCurveTo(o[1], o[2], o[3], o[4], o[5], o[6]);
      }
      const geometry = new THREE.ExtrudeGeometry(sp.toShapes(true), {
        depth: 0.22,
        curveSegments: 6,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.014,
        bevelSegments: 3,
      });
      geometry.computeBoundingBox();
      const bb = geometry.boundingBox;
      const cx = (bb.min.x + bb.max.x) / 2;
      geometry.translate(-cx, -NAME_CAP / 2, -0.11);
      // [front and back faces, extruded sides]
      const materials = [
        new THREE.MeshStandardMaterial({ color: START.dot.clone(), roughness: 0.42, metalness: 0.15, transparent: true, opacity: 0 }),
        new THREE.MeshStandardMaterial({ color: START.a.clone(), roughness: 0.55, metalness: 0.1, transparent: true, opacity: 0 }),
      ];
      return { geometry, materials, x: cx - NAME_WIDTH / 2, halfW: (bb.max.x - bb.min.x) / 2 };
    });
    return { letters };
  }, []);
}

// Per-letter motion state: hover lift, hop spring, flip angle, turn.
function makeLetterState(n) {
  return Array.from({ length: n }, () => ({ lift: 0, y: 0, vy: 0, flip: 0, flipTo: 0, turn: 0, hopAt: [] }));
}
const _c = new THREE.Color();
const _v = new THREE.Vector3();

function Particles({ N, reduced, pointer }) {
  const group = useRef();
  const pedestal = useRef();
  const nameRef = useRef();
  const nameMark = useNameMark();
  const nameFade = useRef(0);
  const shapes = useShapeCache(N);
  const { camera, size } = useThree();

  const { geometry, material, buffers, morph } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const start = scatterShape(N);
    const from = new Float32Array(start);
    const to = new Float32Array(start);
    const rand = new Float32Array(N * 3);
    for (let i = 0; i < rand.length; i++) rand[i] = Math.random();
    const shade = new Float32Array(N * 2).fill(1);
    g.setAttribute('position', new THREE.BufferAttribute(from, 3));
    g.setAttribute('aTo', new THREE.BufferAttribute(to, 3));
    g.setAttribute('aRand', new THREE.BufferAttribute(rand, 3));
    g.setAttribute('aShade', new THREE.BufferAttribute(shade, 2));
    const colA = new Float32Array(N * 4);
    const colB = new Float32Array(N * 4);
    g.setAttribute('aColA', new THREE.BufferAttribute(colA, 4));
    g.setAttribute('aColB', new THREE.BufferAttribute(colB, 4));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50);

    const m = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uMix: { value: 1 },
        uTime: { value: 0 },
        uSize: { value: 2.2 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 1.75) },
        uViewScale: { value: 1 },
        uScanY: { value: 0 },
        uScanOn: { value: reduced ? 0 : 1 },
        uColor: { value: START.dot.clone() },
        uAccent: { value: START.a.clone() },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uAspect: { value: 1 },
        uHover: { value: 0 },
        uPress: { value: 0 },
        uStir: { value: 0 },
        uRipples: { value: [0, 1, 2].map(() => new THREE.Vector3(0, 0, 99)) },
      },
    });
    // Morph state lives with the geometry, so a rebuilt geometry (resize,
    // hot reload) always starts from the scatter it was created with.
    const morph = { shape: 'scatter', mix: 1 };
    return { geometry: g, material: m, morph, buffers: { from, to, rand, shade, colA, colB, scratch: new Float32Array(N * 3) } };
  }, [N, reduced]);

  const smooth = useRef({ x: 0, y: 0, s: 1, ped: 0, rotY: 0, rotX: 0, spin: 0 });
  const cycle = useMemo(() => ({ start: -1 }), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useEffect(() => () => {
    nameMark.letters.forEach((l) => {
      l.geometry.dispose();
      l.materials.forEach((m) => m.dispose());
    });
  }, [nameMark]);
  const letterRefs = useRef([]);
  const letterState = useMemo(() => makeLetterState(nameMark.letters.length), [nameMark]);
  const lastTap = useRef(0);

  useFrame((state, dt) => {
    const st = roomStore.get();
    const u = material.uniforms;
    const delta = Math.min(dt, 0.05);
    u.uTime.value += delta;

    // ---- morph to the requested shape ----
    // "about" is a loop: the figure changes every ABOUT_STEP seconds while
    // the About section is on screen (reduced motion: the record only).
    let want = st.shape;
    if (want === 'about') {
      if (reduced) want = ABOUT_CYCLE[0];
      else {
        if (cycle.start < 0) cycle.start = u.uTime.value;
        const step = Math.floor((u.uTime.value - cycle.start) / ABOUT_STEP);
        want = ABOUT_CYCLE[step % ABOUT_CYCLE.length];
      }
    } else {
      cycle.start = -1;
    }
    want = SAME_AS[want] || want;
    // In the hero, a drawing from the pad replaces the portrait.
    if (want === 'portrait' && st.drawing && st.section === 'intro') want = `draw${st.drawing.id}`;
    if (want !== morph.shape) {
      const pts = shapes.get(want);
      if (pts) {
        const { from, to, rand, shade, colA, colB, scratch } = buffers;
        blendInto(scratch, from, to, rand, reduced ? 1 : morph.mix, shade, colA, colB);
        from.set(scratch);
        to.set(pts);
        const next = pts.shade;
        const nextCol = pts.color;
        // Colour weight: 1 = duotone in the section's inks, 2 = true colour.
        const colAmt = pts.trueColor ? 2 : 1;
        for (let i = 0; i < N; i++) {
          shade[i * 2 + 1] = next ? next[i] : 1;
          if (nextCol) {
            colB[i * 4] = nextCol[i * 3];
            colB[i * 4 + 1] = nextCol[i * 3 + 1];
            colB[i * 4 + 2] = nextCol[i * 3 + 2];
            colB[i * 4 + 3] = colAmt;
          } else {
            // Keep the old rgb so the colour fades out rather than snapping.
            colB[i * 4] = colA[i * 4];
            colB[i * 4 + 1] = colA[i * 4 + 1];
            colB[i * 4 + 2] = colA[i * 4 + 2];
            colB[i * 4 + 3] = 0;
          }
        }
        geometry.attributes.position.needsUpdate = true;
        geometry.attributes.aTo.needsUpdate = true;
        geometry.attributes.aShade.needsUpdate = true;
        geometry.attributes.aColA.needsUpdate = true;
        geometry.attributes.aColB.needsUpdate = true;
        morph.shape = want;
        morph.mix = reduced ? 1 : 0;
        if (want === 'portrait' && !st.ready) roomStore.set({ ready: true });
      }
    }
    if (shapes.isReady() && !st.ready && want !== 'portrait') roomStore.set({ ready: true });
    // Looping shapes morph faster so each one holds for a moment.
    morph.mix = Math.min(1, morph.mix + delta / (ABOUT_CYCLE.includes(want) ? 0.85 : 1.7));
    u.uMix.value = morph.mix;

    // ---- scan beam sweeps top to bottom ----
    const period = 4.2;
    const ph = (u.uTime.value % period) / period;
    u.uScanY.value = 1.9 - ph * 3.8;

    // ---- colours ----
    const tone = pal(st.tone);
    const kc = 1 - Math.pow(0.02, delta);
    u.uColor.value.lerp(tone.dot, kc);
    u.uAccent.value.lerp(tone.a, kc);

    // ---- layout per shape (mobile: centred and smaller) ----
    const mobile = size.width < 760;
    const [lx, ly, ls] = LAYOUT[want.startsWith('draw') ? 'portrait' : want] || [0, 0, 1];
    let tx = mobile ? 0 : lx;
    // On phones the lab page is tall, so it sits higher and smaller.
    const labShape = /^[dtkm]\d$/.test(want);
    // Skills on phones: the heading, chips and card fill the lower two thirds,
    // so the object floats small in the band above them.
    // Journey works the same way: the card pile fills the lower part.
    const skillShape =
      ['skills', 'journey', 'work'].includes(st.section) && !labShape && want !== 'portrait';
    const short = size.height < 700;
    // Journey and Work hold wide objects over a tall card: same band, smaller.
    const journey = skillShape && st.section !== 'skills';
    // Journey on a short phone has no free band, so its object tucks in
    // behind the card pile instead of covering the heading.
    const ty = mobile
      ? want === 'brackets'
        ? 0.2
        : journey
          ? short ? -0.2 : 1.6
          : skillShape
            ? short ? 1.45 : 1.1
            : labShape ? 1.1 : 0.75
      : ly;
    let tsc = mobile
      ? ls *
        (want === 'brackets'
          ? 0.42
          : labShape
            ? 0.46
            : journey
              ? short ? 0.3 : 0.34
              : skillShape
                ? short ? 0.32 : 0.4
                : 0.62)
      : ls;
    // A drawing fills the whole box (wider than the bust), so it sits smaller.
    if (want.startsWith('draw')) tsc *= mobile ? 0.68 : 0.86;
    if (!mobile && /^[pc]\d$/.test(want)) {
      // Project objects sit centred in the ~40% of the screen the (wide) card
      // leaves free, and shrink on narrower windows so they never run into it.
      const halfW = 7 * Math.tan((camera.fov * Math.PI) / 360) * (size.width / size.height);
      tx = Math.sign(lx) * halfW * 0.6;
      tsc = ls * Math.min(1, halfW / 4.1) * 0.8;
    }
    const k = 1 - Math.pow(0.03, delta);
    // Finer dots for the portrait so facial detail resolves.
    u.uSize.value += ((want === 'portrait' ? 1.9 : 2.2) - u.uSize.value) * k;
    const sm = smooth.current;
    sm.x += (tx - sm.x) * k;
    sm.y += (ty - sm.y) * k;
    sm.s += (tsc - sm.s) * k;
    sm.ped += ((NO_PEDESTAL.has(want) ? 0 : 1) - sm.ped) * k;

    // pointer parallax + slow spin on the skill objects
    // Round objects turn continuously; the flat-fronted ones (UI layers, server
    // rack) sway instead so their faces stay readable.
    // The angle is integrated (not derived from the clock) so changing shape
    // never makes the object jump.
    const t = state.clock.elapsedTime;
    if (!reduced && SPINS.test(want)) {
      if (want === 's1' || want === 's2') {
        const goal = Math.sin(t * 0.35) * 0.55 + 0.35;
        let diff = (goal - sm.spin) % (Math.PI * 2);
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        sm.spin += diff * (1 - Math.pow(0.2, delta));
      } else {
        sm.spin += delta * 0.12;
      }
    } else {
      let diff = (0 - sm.spin) % (Math.PI * 2);
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      sm.spin += diff * k;
    }
    const spin = sm.spin;
    // The portrait turns less so the face stays readable from the side.
    // The portrait and the lab page turn less so they stay readable.
    const prY = reduced ? 0 : pointer.current.x * (want === 'portrait' ? 0.2 : want === 'd0' ? 0.14 : 0.38);
    const prX = reduced ? 0 : -pointer.current.y * (want === 'd0' ? 0.06 : 0.12);
    sm.rotY += (prY - sm.rotY) * k;
    sm.rotX += (prX - sm.rotX) * k;

    const g = group.current;
    g.position.set(sm.x, sm.y, camera.position.z - 7);
    g.scale.setScalar(sm.s);
    g.rotation.set(sm.rotX, sm.rotY + spin, 0);

    // ---- pointer interaction ----
    const pt = pointer.current;
    const interactive = !reduced;
    u.uAspect.value = size.width / size.height;
    // Figures scale with the viewport height, so the dots must too, or a big
    // screen shows the same dots spread further apart.
    u.uViewScale.value = Math.min(1.8, Math.max(0.6, size.height / 900));
    const km = 1 - Math.pow(0.0005, delta); // quick follow, slight trail
    u.uMouse.value.x += (pt.nx - u.uMouse.value.x) * km;
    u.uMouse.value.y += (pt.ny - u.uMouse.value.y) * km;
    u.uHover.value += ((interactive && pt.inside && !st.dialogOpen ? 1 : 0) - u.uHover.value) * (1 - Math.pow(0.01, delta));
    // Holding ramps up over ~half a second (a click barely moves it); release eases back.
    const pressK = pt.pressed ? 1 - Math.pow(0.08, delta) : 1 - Math.pow(0.004, delta);
    u.uPress.value += ((interactive && pt.pressed ? 1 : 0) - u.uPress.value) * pressK;
    pt.speed *= Math.pow(0.02, delta); // decays when the pointer stops
    u.uStir.value += (Math.min(1, pt.speed) - u.uStir.value) * (1 - Math.pow(0.02, delta));
    const now = performance.now();
    u.uRipples.value.forEach((r, idx) => {
      const rp = pt.ripples[idx];
      if (rp && interactive) r.set(rp.x, rp.y, (now - rp.t) / 1000);
      else r.z = 99;
    });

    // Tell the cursor when it is over the dots (an ellipse around the shape).
    tmp.copy(g.position).project(camera);
    const unitsToNdc = 1 / ((camera.position.z - g.position.z) * Math.tan((camera.fov * Math.PI) / 360));
    const ex = (1.35 * sm.s * unitsToNdc) / u.uAspect.value;
    const ey = 1.65 * sm.s * unitsToNdc;
    const qx = (pt.nx - tmp.x) / ex;
    const qy = (pt.ny - tmp.y) / ey;
    const over = interactive && pt.inside && !st.dialogOpen && want !== 'scatter' && qx * qx + qy * qy < 1;
    let nameHot = false;

    if (pedestal.current) {
      pedestal.current.position.set(sm.x, sm.y - 1.62 * sm.s, camera.position.z - 7);
      pedestal.current.scale.setScalar(sm.s);
      pedestal.current.children.forEach((c) => {
        c.material.opacity = (c.userData.base || 0.5) * sm.ped;
        c.material.color.lerp(tone.dot, k);
      });
    }

    // ---- the name, standing on the pedestal in front of the portrait ----
    if (nameRef.current) {
      // Phones stack the intro copy under the portrait, so the name stays off.
      const showName = !mobile && want === 'portrait' && morph.shape === 'portrait' && morph.mix > 0.55;
      nameFade.current += ((showName ? 1 : 0) - nameFade.current) * (1 - Math.pow(0.04, delta));
      const f = nameFade.current;
      const nm = nameRef.current;
      nm.visible = f > 0.01;
      if (nm.visible) {
        const bob = reduced ? 0 : Math.sin(t * 0.8) * 0.015;
        nm.position.set(sm.x, sm.y - 1.4 * sm.s + bob + (1 - f) * -0.25, camera.position.z - 7 + 0.95 * sm.s);
        nm.scale.setScalar(NAME_SCALE * sm.s);
        nm.rotation.set(sm.rotX * 0.5 - 0.06, sm.rotY * 0.7, 0);
        nm.updateMatrixWorld(true);

        // Where the pointer is relative to each letter, in em (y up).
        const live = interactive && pt.inside && !st.dialogOpen && f > 0.5;
        const hits = [];
        nameMark.letters.forEach((l, li) => {
          tmp.set(l.x, NAME_CAP / 2, 0).applyMatrix4(nm.matrixWorld).project(camera);
          _v.set(l.x + 1, NAME_CAP / 2, 0).applyMatrix4(nm.matrixWorld).project(camera);
          const pxPerEm = Math.max(1, Math.hypot((_v.x - tmp.x) * size.width, (_v.y - tmp.y) * size.height) / 2);
          const toEm = (nx, ny) => [((nx - tmp.x) * size.width) / 2 / pxPerEm, ((ny - tmp.y) * size.height) / 2 / pxPerEm];
          const [dx, dy] = toEm(pt.nx, pt.ny);
          hits[li] = { dx, dy, toEm, inside: live && Math.abs(dx) < l.halfW + 0.05 && Math.abs(dy) < NAME_CAP / 2 + 0.08 };
        });
        nameHot = hits.some((h) => h.inside);

        // A click on a letter flips it, and a hop runs out along the word.
        const now2 = performance.now();
        pt.ripples.forEach((rp) => {
          if (!rp || rp.t <= lastTap.current) return;
          lastTap.current = rp.t;
          if (!live) return;
          const hit = hits.findIndex((h, li) => {
            const [dx, dy] = h.toEm(rp.x, rp.y);
            return Math.abs(dx) < nameMark.letters[li].halfW + 0.05 && Math.abs(dy) < NAME_CAP / 2 + 0.08;
          });
          if (hit < 0) return;
          // A whoosh for the flip, then little pops as the hop runs down the word.
          sfx.flip();
          letterState.forEach((_, j) => {
            const d = Math.abs(j - hit);
            if (d > 0 && d < 5) setTimeout(() => sfx.pop(1.5 - d * 0.12), d * 70);
          });
          letterState[hit].flipTo += Math.PI * 2;
          letterState.forEach((s, j) => {
            const d = Math.abs(j - hit);
            s.hopAt.push([now2 + d * 70, 3.4 * Math.exp(-d * 0.45)]);
          });
        });

        const kl = 1 - Math.pow(0.0008, delta);
        const kf = 1 - Math.pow(0.015, delta); // a flip takes ~0.8s
        nameMark.letters.forEach((l, li) => {
          const s = letterState[li];
          const h = hits[li];
          const near = live && Math.abs(h.dy) < 1.2 ? Math.max(0, 1 - Math.abs(h.dx) / 1.4) : 0;
          const goal = h.inside ? 1 : near * near * 0.45;
          s.lift += (goal - s.lift) * kl;
          s.turn += ((h.inside ? Math.max(-1, Math.min(1, h.dx / l.halfW)) * 0.35 : 0) - s.turn) * kl;
          s.hopAt = s.hopAt.filter(([at, amp]) => {
            if (at > now2) return true;
            s.vy += amp;
            return false;
          });
          s.vy += (-60 * s.y - 9 * s.vy) * delta;
          s.y += s.vy * delta;
          s.flip += (s.flipTo - s.flip) * kf;

          const mesh = letterRefs.current[li];
          if (!mesh) return;
          mesh.position.set(l.x, NAME_CAP / 2 + s.lift * 0.26 + s.y, s.lift * 0.4);
          mesh.rotation.set(s.flip - s.lift * 0.32, s.turn, 0);
          mesh.scale.setScalar(1 + s.lift * 0.18);
          // Hovered letters swap inks: accent face, ink sides.
          const [face, side] = l.materials;
          face.opacity = f;
          side.opacity = f;
          face.color.lerp(_c.copy(tone.dot).lerp(tone.a, s.lift), kl);
          side.color.lerp(_c.copy(tone.a).lerp(tone.dot, s.lift * 0.85), kl);
        });
      }
    }
    if ((over || nameHot) !== st.dotsHover) roomStore.set({ dotsHover: over || nameHot });

    // ---- document lab: pin the detection boxes onto the page's regions ----
    if (labBoxes.size) {
      const regions = st.section === 'lab' ? shapes.get('d0')?.regions : null;
      const live = !!regions && morph.shape === 'd0' && morph.mix > 0.8 && (st.shape === 'd1' || st.shape === 'd2');
      labBoxes.forEach((el, idx) => {
        if (el.dataset.live !== (live ? '1' : '0')) el.dataset.live = live ? '1' : '0';
        const r = regions && regions[idx];
        if (!r) return;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (let c = 0; c < 4; c++) {
          tmp.set(c & 1 ? r[2] : r[0], c & 2 ? r[3] : r[1], 0);
          tmp.applyEuler(g.rotation).multiplyScalar(sm.s).add(g.position).project(camera);
          const sx = (tmp.x * 0.5 + 0.5) * size.width;
          const sy = (-tmp.y * 0.5 + 0.5) * size.height;
          if (sx < x0) x0 = sx;
          if (sx > x1) x1 = sx;
          if (sy < y0) y0 = sy;
          if (sy > y1) y1 = sy;
        }
        el.style.transform = `translate3d(${x0.toFixed(1)}px, ${y0.toFixed(1)}px, 0)`;
        el.style.width = `${(x1 - x0).toFixed(1)}px`;
        el.style.height = `${(y1 - y0).toFixed(1)}px`;
      });
    }

    // ---- skill labels orbit the skill object (projected DOM nodes) ----
    const showLabels = st.section === 'skills' && !mobile;
    let i = 0;
    const total = skillLabels.size || 1;
    const golden = Math.PI * (3 - Math.sqrt(5));
    skillLabels.forEach((el) => {
      const yy = 1 - ((i + 0.5) / total) * 2;
      const r = Math.sqrt(1 - yy * yy);
      const th = golden * i * 3.1;
      tmp.set(Math.cos(th) * r * 1.6, yy * 1.5, Math.sin(th) * r * 1.6);
      tmp.applyEuler(g.rotation).multiplyScalar(sm.s).add(g.position);
      const depth = tmp.z - g.position.z; // -2..2, positive = toward viewer
      tmp.project(camera);
      const x = (tmp.x * 0.5 + 0.5) * size.width;
      const y = (-tmp.y * 0.5 + 0.5) * size.height;
      const near = (depth + 2) / 4; // 0 far .. 1 near
      const focus = st.skillFocus;
      const match = !focus || el.dataset.cat === focus;
      const op = showLabels ? (0.25 + near * 0.75) * (match ? 1 : 0.18) : 0;
      el.style.opacity = op.toFixed(3);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${(0.7 + near * 0.5).toFixed(3)})`;
      el.style.filter = near < 0.35 ? `blur(${((0.35 - near) * 6).toFixed(2)}px)` : 'none';
      el.style.zIndex = String(Math.round(near * 100));
      el.dataset.match = match ? '1' : '0';
      i++;
    });
  });

  return (
    <>
      <points ref={group} geometry={geometry} material={material} frustumCulled={false} />
      <group ref={nameRef} visible={false}>
        {nameMark.letters.map((l, li) => (
          <mesh
            key={li}
            ref={(m) => {
              letterRefs.current[li] = m;
            }}
            position={[l.x, NAME_CAP / 2, 0]}
            geometry={l.geometry}
            material={l.materials}
          />
        ))}
      </group>
      <group ref={pedestal}>
        {[1.95, 1.5, 1.0].map((r, idx) => (
          <lineLoop key={r} rotation={[-Math.PI / 2, 0, 0]} userData={{ base: idx === 0 ? 0.55 : 0.28 }}>
            <bufferGeometry
              attach="geometry"
              onUpdate={(geo) => {
                const pts = [];
                for (let a = 0; a < 128; a++) {
                  const t = (a / 128) * Math.PI * 2;
                  pts.push(new THREE.Vector3(Math.cos(t) * r, Math.sin(t) * r, 0));
                }
                geo.setFromPoints(pts);
              }}
            />
            <lineBasicMaterial attach="material" transparent opacity={0.4} />
          </lineLoop>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} userData={{ base: 0.07 }}>
          <circleGeometry args={[1.95, 96]} />
          <meshBasicMaterial transparent opacity={0.07} depthWrite={false} />
        </mesh>
      </group>
    </>
  );
}

/* --------------------------------------------------------------------------
   The corridor: wireframe frames the camera walks through, plus floor lines.
   -------------------------------------------------------------------------- */
const CORRIDOR_LEN = 96;
function Corridor() {
  const lines = useRef();
  const geometry = useMemo(() => {
    const v = [];
    const W = 7.5, H = 4.6, floor = -2.4;
    for (let z = 0; z > -CORRIDOR_LEN; z -= 6) {
      // a frame
      const top = floor + H * 1.25;
      v.push(-W, floor, z, -W, top, z, -W, top, z, W, top, z, W, top, z, W, floor, z);
      // inner frame, the "bracket" of Krupowies, simplified to lines
      const iw = W * 0.82;
      const it = top - 0.5;
      v.push(-iw, floor, z - 0.6, -iw, it, z - 0.6, -iw, it, z - 0.6, -iw + 0.9, it, z - 0.6);
      v.push(iw, floor, z - 0.6, iw, it, z - 0.6, iw, it, z - 0.6, iw - 0.9, it, z - 0.6);
      // cross line on the floor
      v.push(-W, floor, z, W, floor, z);
    }
    // floor rails
    for (let x = -W; x <= W + 0.01; x += W / 4) v.push(x, -2.4, 10, x, -2.4, -CORRIDOR_LEN);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    return g;
  }, []);

  useFrame((_, dt) => {
    const tone = pal(roomStore.get().tone);
    lines.current.material.color.lerp(tone.line, 1 - Math.pow(0.02, Math.min(dt, 0.05)));
  });

  return (
    <lineSegments ref={lines} geometry={geometry}>
      <lineBasicMaterial color={START.line} fog />
    </lineSegments>
  );
}

function Rig({ reduced }) {
  const { camera, scene, gl } = useThree();
  const p = useRef(0);
  useMemo(() => {
    scene.fog = new THREE.Fog(START.bg.clone(), 6, 34);
    gl.setClearColor(START.bg);
  }, [scene, gl]);
  useFrame((_, dt) => {
    const st = roomStore.get();
    const delta = Math.min(dt, 0.05);
    p.current += (st.progress - p.current) * (reduced ? 1 : 1 - Math.pow(0.04, delta));
    camera.position.z = 8 - p.current * (CORRIDOR_LEN - 22);
    camera.position.y = 0.15;
    const tone = pal(st.tone);
    const k = 1 - Math.pow(0.03, delta);
    scene.fog.color.lerp(tone.bg, k);
    const c = new THREE.Color();
    gl.getClearColor(c);
    c.lerp(tone.bg, k);
    gl.setClearColor(c);
  });
  return null;
}

export default function Stage() {
  const pointer = useRef({
    x: 0, y: 0, // -0.5..0.5, for parallax
    nx: 0, ny: 0, // NDC, for the shader
    inside: false,
    pressed: false,
    speed: 0,
    ripples: [],
    next: 0,
  });
  const reduced = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );
  const N = useMemo(() => (typeof window !== 'undefined' && window.innerWidth < 760 ? 14000 : 40000), []);

  useEffect(() => {
    const p = pointer.current;
    // Presses on controls and forms should not stir the dots.
    const isControl = (t) =>
      t && t.closest && t.closest('a, button, input, textarea, select, label, [role="dialog"]');
    let lastT = performance.now();
    const place = (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -((e.clientY / window.innerHeight) * 2 - 1);
      const now = performance.now();
      const dt = Math.max(8, now - lastT) / 1000;
      lastT = now;
      const v = Math.hypot(nx - p.nx, ny - p.ny) / dt; // NDC per second
      if (p.inside) p.speed = Math.max(p.speed, Math.min(1.5, v / 2.5));
      p.nx = nx;
      p.ny = ny;
      p.x = e.clientX / window.innerWidth - 0.5;
      p.y = e.clientY / window.innerHeight - 0.5;
    };
    // A pointer over an open dialog (the résumé) is not over the dots.
    const overDialog = (t) => t && t.closest && t.closest('[role="dialog"]');
    const onMove = (e) => {
      place(e);
      p.inside = !overDialog(e.target);
    };
    const onDown = (e) => {
      place(e);
      p.inside = !overDialog(e.target);
      if (isControl(e.target)) return;
      p.pressed = true;
      p.ripples[p.next % 3] = { x: p.nx, y: p.ny, t: performance.now() };
      p.next++;
    };
    const onUp = (e) => {
      p.pressed = false;
      // A finger lifting means the "pointer" is gone.
      if (e.pointerType === 'touch') p.inside = false;
    };
    const onLeave = () => {
      p.inside = false;
      p.pressed = false;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
    };
  }, []);

  return (
    <div className="rr-stage" aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ fov: 40, near: 0.1, far: 60, position: [0, 0.15, 8] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[-3, 4, 6]} intensity={2.2} />
        <directionalLight position={[4, -1, 3]} intensity={0.4} color="#ffffff" />
        <Rig reduced={reduced} />
        <Corridor />
        <Particles N={N} reduced={reduced} pointer={pointer} />
      </Canvas>
    </div>
  );
}
