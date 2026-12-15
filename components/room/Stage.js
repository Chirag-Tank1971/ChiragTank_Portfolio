/* eslint-disable react-hooks/immutability, react-hooks/purity --
   React Three Fiber renders imperatively: Three.js objects (camera, uniforms,
   buffers) are created once and mutated every frame inside useFrame, which
   these React Compiler rules flag by design. */
import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { roomStore, skillLabels } from '../../lib/roomStore';
import {
  portraitShape,
  textShape,
  pageShape,
  chipShape,
  seatsShape,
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
} from '../../lib/shapes';

/* --------------------------------------------------------------------------
   Palette for the two tones the page moves between.
   -------------------------------------------------------------------------- */
const TONES = {
  ink: { bg: new THREE.Color('#0b0c0f'), dot: new THREE.Color('#ece9e3'), line: new THREE.Color('#2a2d35') },
  paper: { bg: new THREE.Color('#ecebe5'), dot: new THREE.Color('#16181d'), line: new THREE.Color('#c9c8c0') },
};
const ACCENT = new THREE.Color('#ff6b35');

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
  brackets: [0, 0.15, 1],
};
const NO_PEDESTAL = new Set(['scatter', 'brackets', 's0', 's1', 's2', 's3', 's4', 's5']);
const SPINS = /^s\d$/; // shapes that turn slowly on their own

const ABOUT_CYCLE = ['a0', 'a1', 'a2', 'a3'];
const ABOUT_STEP = 2; // seconds per figure
// Shapes drawn from web fonts: generated only once the fonts have loaded.
const TEXT_SHAPES = new Set(['j0', 'j1', 'j2', 'j3', 'j4', 'a1', 'a3']);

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
  uniform float uScanY;
  uniform float uScanOn;
  varying float vScan;
  varying float vAlpha;
  varying float vGlow;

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

    // Idle breathing.
    p += vec3(sin(uTime * 0.7 + aRand.z * 12.0), cos(uTime * 0.6 + aRand.y * 12.0), 0.0) * 0.008;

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

    float shade = mix(aShade.x, aShade.y, m);
    vec4 col = mix(aColA, aColB, m);
    vColor = col.rgb;
    vColorAmt = col.a;
    float size = uSize * (0.55 + aRand.y * 0.6) * (0.6 + shade * 0.55) * (1.0 + vScan * 1.4) * (1.0 + vGlow * 0.9);
    gl_PointSize = size * uPixelRatio * (7.0 / -mv.z);
    vAlpha = min(1.0, (0.6 + aRand.z * 0.4) * (0.15 + shade * 0.85) + vGlow * 0.4);
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uAccent;
  varying float vScan;
  varying float vAlpha;
  varying vec3 vColor;
  varying float vColorAmt;
  varying float vGlow;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float a = smoothstep(0.5, 0.2, r) * vAlpha;
    vec3 base = mix(uColor, vColor, vColorAmt);
    // Touched dots warm toward the accent; the scan beam is full accent.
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

function Particles({ N, reduced, pointer }) {
  const group = useRef();
  const pedestal = useRef();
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
        uScanY: { value: 0 },
        uScanOn: { value: reduced ? 0 : 1 },
        uColor: { value: TONES.ink.dot.clone() },
        uAccent: { value: ACCENT.clone() },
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
    if (want !== morph.shape) {
      const pts = shapes.get(want);
      if (pts) {
        const { from, to, rand, shade, colA, colB, scratch } = buffers;
        blendInto(scratch, from, to, rand, reduced ? 1 : morph.mix, shade, colA, colB);
        from.set(scratch);
        to.set(pts);
        const next = pts.shade;
        const nextCol = pts.color;
        for (let i = 0; i < N; i++) {
          shade[i * 2 + 1] = next ? next[i] : 1;
          if (nextCol) {
            colB[i * 4] = nextCol[i * 3];
            colB[i * 4 + 1] = nextCol[i * 3 + 1];
            colB[i * 4 + 2] = nextCol[i * 3 + 2];
            colB[i * 4 + 3] = 1;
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

    // ---- tone ----
    const tone = TONES[st.tone] || TONES.ink;
    u.uColor.value.lerp(tone.dot, 1 - Math.pow(0.02, delta));

    // ---- layout per shape (mobile: centred and smaller) ----
    const mobile = size.width < 760;
    const [lx, ly, ls] = LAYOUT[want] || [0, 0, 1];
    let tx = mobile ? 0 : lx;
    const ty = mobile ? (want === 'brackets' ? 0.2 : 0.75) : ly;
    let tsc = mobile ? ls * (want === 'brackets' ? 0.42 : 0.62) : ls;
    if (!mobile && /^[pc]\d$/.test(want)) {
      // Project objects sit centred in the half of the screen the card leaves
      // free, and shrink on narrower windows so they never run into the card.
      const halfW = 7 * Math.tan((camera.fov * Math.PI) / 360) * (size.width / size.height);
      tx = Math.sign(lx) * halfW * 0.5;
      tsc = ls * Math.min(1, halfW / 4.1);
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
    const prY = reduced ? 0 : pointer.current.x * (want === 'portrait' ? 0.2 : 0.38);
    const prX = reduced ? 0 : -pointer.current.y * 0.12;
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
    if (over !== st.dotsHover) roomStore.set({ dotsHover: over });

    if (pedestal.current) {
      pedestal.current.position.set(sm.x, sm.y - 1.62 * sm.s, camera.position.z - 7);
      pedestal.current.scale.setScalar(sm.s);
      pedestal.current.children.forEach((c) => {
        c.material.opacity = (c.userData.base || 0.5) * sm.ped;
        c.material.color.lerp(tone.dot, k);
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
    const tone = TONES[roomStore.get().tone] || TONES.ink;
    lines.current.material.color.lerp(tone.line, 1 - Math.pow(0.02, Math.min(dt, 0.05)));
  });

  return (
    <lineSegments ref={lines} geometry={geometry}>
      <lineBasicMaterial color="#2a2d35" fog />
    </lineSegments>
  );
}

function Rig({ reduced }) {
  const { camera, scene, gl } = useThree();
  const p = useRef(0);
  useMemo(() => {
    scene.fog = new THREE.Fog(TONES.ink.bg.clone(), 6, 34);
    gl.setClearColor(TONES.ink.bg);
  }, [scene, gl]);
  useFrame((_, dt) => {
    const st = roomStore.get();
    const delta = Math.min(dt, 0.05);
    p.current += (st.progress - p.current) * (reduced ? 1 : 1 - Math.pow(0.04, delta));
    camera.position.z = 8 - p.current * (CORRIDOR_LEN - 22);
    camera.position.y = 0.15;
    const tone = TONES[st.tone] || TONES.ink;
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
  const N = useMemo(() => (typeof window !== 'undefined' && window.innerWidth < 760 ? 12000 : 30000), []);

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
        <Rig reduced={reduced} />
        <Corridor />
        <Particles N={N} reduced={reduced} pointer={pointer} />
      </Canvas>
    </div>
  );
}
