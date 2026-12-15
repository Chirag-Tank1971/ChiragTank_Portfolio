// Tiny shared store between the DOM (scroll director, nav, rails) and the
// WebGL scene. The scene reads it every frame; React UI subscribes to it.

const state = {
  shape: 'portrait', // which point set the particles should form
  tone: 'ink', // 'ink' (dark) or 'paper' (light)
  zone: 'Front desk',
  section: 'intro',
  progress: 0, // 0..1 over the whole page
  chapter: 0, // active chapter inside a pinned section
  pinned: false, // a pinned section currently fills the viewport
  skillFocus: null, // highlighted skill category
  ready: false,
  dotsHover: false, // pointer is over the particle figure
  dialogOpen: false, // a modal (the résumé) covers the scene
};

const listeners = new Set();

export const roomStore = {
  get: () => state,
  set(patch) {
    let changed = false;
    for (const k in patch) {
      if (state[k] !== patch[k]) {
        state[k] = patch[k];
        changed = true;
      }
    }
    if (changed) listeners.forEach((fn) => fn(state));
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

// Skill labels register their DOM nodes so the scene can place them in 3D.
export const skillLabels = new Map();
