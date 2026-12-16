import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { roomStore, skillLabels } from '../../lib/roomStore';
import TargetCursor from '../reactbits/TargetCursor';
import { paletteOf, INK, WHITE } from '../../lib/palette';
import { StickerSheet } from './StickerName';
import { StatusLabel, ResumeLabel, SoundToggle } from './feedback';

export const FOLIOS = 180;

export function useRoom(selector) {
  const [v, setV] = useState(() => selector(roomStore.get()));
  useEffect(() => roomStore.subscribe((s) => setV(selector(s))), [selector]);
  return v;
}

const selSection = (s) => s.section;
const selZone = (s) => s.zone;
const selChapter = (s) => s.chapter;
const selReady = (s) => s.ready;
const selPinned = (s) => s.pinned;

function scrollToY(y) {
  if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.4 });
  else window.scrollTo({ top: y });
}

export function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  scrollToY(el.getBoundingClientRect().top + window.scrollY);
}

/* --------------------------------------------------------------------------
   Director: maps scroll position to the scene state.
   Any element with data-room takes part:
     data-scene="portrait"           fixed shape
     data-chapters="5" data-prefix="j"   pinned chapters -> j0..j4
     data-tone="red|blue|green|sun|sky|stamp"  data-zone="Reading room"  data-section="about"
   -------------------------------------------------------------------------- */
// `key` re-runs the director when the page content changes without a scroll
// (moving between case files keeps the same page component mounted).
export function useDirector(key) {
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const mid = vh * 0.5;
      const els = document.querySelectorAll('[data-room]');
      let pick = els[0];
      els.forEach((el) => {
        if (el.getBoundingClientRect().top <= mid) pick = el;
      });
      if (!pick) return;
      const d = pick.dataset;
      const rect = pick.getBoundingClientRect();
      let chapter = 0;
      if (d.chapters) {
        const n = Number(d.chapters);
        const local = Math.min(0.999, Math.max(0, (mid - rect.top) / rect.height));
        chapter = Math.floor(local * n);
      }
      const shape = d.scene || `${d.prefix}${chapter}`;
      const max = document.documentElement.scrollHeight - vh;
      // Pinned: the sticky stage fills the viewport (used by the chapter rail).
      const pinned = !!d.chapters && rect.top <= 2 && rect.bottom >= vh - 2;
      roomStore.set({
        shape,
        chapter,
        pinned,
        tone: d.tone || 'red',
        zone: d.zone || '',
        section: d.section || '',
        progress: max > 0 ? Math.min(1, window.scrollY / max) : 0,
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [key]);
}

/* Copies the active tone into data-tone and its palette (lib/palette.js)
   into CSS variables on the page root. The variables are registered with
   @property in room.css, so they fade between sections instead of jumping. */
export function usePalette() {
  useEffect(() => {
    let last = '';
    const apply = (s) => {
      const el = document.querySelector('.rr');
      if (!el) return;
      if (el.dataset.tone !== s.tone) el.dataset.tone = s.tone;
      if (s.tone === last) return;
      last = s.tone;
      const p = paletteOf(s.tone);
      el.style.setProperty('--accent', p.a);
      el.style.setProperty('--accent-text', p.text);
      el.style.setProperty('--on-accent', p.on);
      el.style.setProperty('--bg', p.bg);
      document.body.style.backgroundColor = p.bg;
    };
    apply(roomStore.get());
    return roomStore.subscribe(apply);
  }, []);
}

/* --------------------------------------------------------------------------
   Section URLs: the address bar follows the section on screen (/about,
   /lab, /work, ...; the intro is /), and opening one of those paths lands on
   that section. next.config.js rewrites the paths to the home page.
   Old /#work style links still work and are tidied into /work.
   -------------------------------------------------------------------------- */
export const SECTION_PATHS = ['about', 'skills', 'journey', 'lab', 'work', 'contact'];
const pathOf = (section) => (SECTION_PATHS.includes(section) ? `/${section}` : '/');

function jumpTo(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY;
  // force: the preloader keeps Lenis stopped while it is up.
  if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo(0, y);
}

function setPath(path) {
  if (window.location.pathname === path && !window.location.hash) return;
  // Keep Next's own history state (and update its `as`) so back/forward
  // between the home page and the case files keeps working.
  const state = window.history.state && typeof window.history.state === 'object'
    ? { ...window.history.state, as: path }
    : window.history.state;
  window.history.replaceState(state, '', path + window.location.search);
}

export function useSectionUrl() {
  useEffect(() => {
    const fromPath = window.location.pathname.replace(/^\/+|\/+$/g, '');
    const fromHash = decodeURIComponent(window.location.hash.slice(1));
    const target = SECTION_PATHS.includes(fromPath) ? fromPath : SECTION_PATHS.includes(fromHash) ? fromHash : '';

    let syncing = !target;
    let last = '';
    const sync = (s) => {
      if (!syncing || !s.section || s.section === last) return;
      last = s.section;
      setPath(pathOf(s.section === 'approach' ? 'intro' : s.section));
    };

    const timers = [];
    if (target) {
      // Jump behind the preloader, then a few more times once it has gone
      // (fonts and the stage can still shift the layout), then start
      // following the scroll. A wheel, touch or key press ends it early.
      const raf = requestAnimationFrame(() => jumpTo(target));
      timers.push(() => cancelAnimationFrame(raf));
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        setPath(pathOf(target));
        last = target;
        syncing = true;
      };
      const user = () => finish();
      const opts = { passive: true, once: true };
      ['wheel', 'touchstart', 'keydown'].forEach((ev) => window.addEventListener(ev, user, opts));
      timers.push(() => ['wheel', 'touchstart', 'keydown'].forEach((ev) => window.removeEventListener(ev, user)));
      let settled = false;
      const settle = (s) => {
        if (settled || !s.loaded) return;
        settled = true;
        [0, 250, 600].forEach((ms, k, all) => {
          const t = setTimeout(() => {
            if (done) return;
            jumpTo(target);
            if (k === all.length - 1) setTimeout(finish, 200);
          }, ms);
          timers.push(() => clearTimeout(t));
        });
      };
      settle(roomStore.get());
      timers.push(roomStore.subscribe(settle));
    }

    const off = roomStore.subscribe(sync);
    return () => {
      off();
      timers.forEach((f) => f());
    };
  }, []);
}

export function scrollToChapter(sectionId, i) {
  const el = document.getElementById(sectionId);
  if (!el) return;
  const n = Number(el.dataset.chapters || 1);
  const top = el.getBoundingClientRect().top + window.scrollY;
  scrollToY(top + ((i + 0.35) / n) * el.offsetHeight - window.innerHeight * 0.5);
}

/* --------------------------------------------------------------------------
   Preloader: a counter while the photo and fonts load, then a wipe.
   -------------------------------------------------------------------------- */
export function Preloader() {
  const ready = useRoom(selReady);
  const [n, setN] = useState(0);
  const [gone, setGone] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    window.__lenis?.stop();
    roomStore.set({ loaded: false });
    const t = setTimeout(() => setTimedOut(true), 4500);
    return () => clearTimeout(t);
  }, []);

  const done = ready || timedOut;
  useEffect(() => {
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = (now - start) / 1400;
      const target = done ? 100 : Math.min(88, t * 88);
      setN((prev) => {
        const next = prev + (target - prev) * 0.12;
        return Math.abs(target - next) < 0.6 ? target : next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [done]);

  useEffect(() => {
    if (done && n >= 100) {
      const t = setTimeout(() => {
        setGone(true);
        roomStore.set({ loaded: true });
        window.__lenis?.start();
      }, 350);
      return () => clearTimeout(t);
    }
  }, [done, n]);

  return (
    <AnimatePresence>
      {!gone && (
        <motion.div
          className="rr-preloader"
          role="status"
          exit={{ clipPath: 'inset(0 0 100% 0)' }}
          initial={{ clipPath: 'inset(0 0 0% 0)' }}
          transition={{ duration: 0.9, ease: [0.65, 0, 0.35, 1] }}
        >
          <StickerSheet progress={n} />
          <div className="rr-pre-inner">
            <span className="rr-pre-script" lang="hi">चिराग टंक</span>
            <span className="rr-pre-count" aria-hidden="true">
              {String(Math.round(n)).padStart(3, '0')}
            </span>
            <span className="rr-pre-label">{n >= 100 ? 'Ready' : 'Calibrating scanner'}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* --------------------------------------------------------------------------
   Top bar: name pill, numbered nav pill, status + résumé.
   -------------------------------------------------------------------------- */
export const NAV = [
  ['intro', 'Intro'],
  ['about', 'About'],
  ['skills', 'Skills'],
  ['journey', 'Journey'],
  ['lab', 'Lab'],
  ['work', 'Work'],
  ['contact', 'Contact'],
];

export function TopBar({ onOpenResume }) {
  const section = useRoom(selSection);
  const [open, setOpen] = useState(false);
  const active = section === 'approach' ? 'intro' : section;

  const go = (e, id) => {
    e.preventDefault();
    setOpen(false);
    scrollToId(id);
  };

  return (
    <header className="rr-top">
      <a href={pathOf('intro')} className="rr-pill rr-brand" onClick={(e) => go(e, 'intro')}>
        <span className="rr-brand-mark" aria-hidden="true">[ct]</span>
        <span>Chirag Tank</span>
      </a>

      <nav className="rr-pill rr-nav" aria-label="Sections">
        {NAV.map(([id, label], i) => (
          <a
            key={id}
            href={pathOf(id)}
            onClick={(e) => go(e, id)}
            className={active === id ? 'is-active' : ''}
            aria-current={active === id ? 'true' : undefined}
          >
            {active === id && <motion.span layoutId="rr-nav-hl" className="rr-nav-hl" transition={{ type: 'spring', stiffness: 380, damping: 34 }} />}
            <span className="rr-nav-num">{String(i + 1).padStart(2, '0')}</span>
            <span className="rr-nav-label">{label}</span>
          </a>
        ))}
      </nav>

      <div className="rr-top-right">
        <a href={pathOf('contact')} className="rr-pill rr-status" onClick={(e) => go(e, 'contact')}>
          <StatusLabel />
        </a>
        <button type="button" className="rr-pill rr-resume" onClick={onOpenResume}>
          <ResumeLabel />
        </button>
        <SoundToggle />
        <button
          type="button"
          className="rr-pill rr-menu-btn"
          aria-expanded={open}
          aria-controls="rr-menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="rr-menu"
            className="rr-menu"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Sections"
          >
            {NAV.map(([id, label], i) => (
              <a key={id} href={pathOf(id)} onClick={(e) => go(e, id)}>
                <span className="rr-nav-num">{String(i + 1).padStart(2, '0')}</span>
                {label}
              </a>
            ))}
            <button type="button" className="rr-btn" onClick={() => { setOpen(false); onOpenResume(); }}>
              View résumé
            </button>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

/* --------------------------------------------------------------------------
   Zone rail (right edge): where you are in the archive, as a folio count.
   -------------------------------------------------------------------------- */
export function ZoneRail() {
  const zone = useRoom(selZone);
  const dot = useRef(null);
  const num = useRef(null);
  useEffect(
    () =>
      roomStore.subscribe((s) => {
        if (dot.current) dot.current.style.top = `${(s.progress * 100).toFixed(2)}%`;
        if (num.current) num.current.textContent = String(Math.round(s.progress * FOLIOS)).padStart(3, '0');
      }),
    []
  );
  return (
    <div className="rr-rail" aria-hidden="true">
      <div className="rr-rail-track">
        <span ref={dot} className="rr-rail-dot">
          <span className="rr-rail-tag">
            {zone} <span className="rr-rail-sep">·</span> Folio <span ref={num}>000</span> / {FOLIOS}
          </span>
        </span>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
   Chapter rail (bottom): stops inside the pinned Journey, Lab and Work sections.
   -------------------------------------------------------------------------- */
// A set can list its chapters per lab (`byLab`) when the section has tabs.
const selLab = (s) => s.lab;
export function ChapterRail({ sets }) {
  const section = useRoom(selSection);
  const chapter = useRoom(selChapter);
  const pinned = useRoom(selPinned);
  const lab = useRoom(selLab);
  const raw = pinned ? sets[section] : null;
  const set = raw && raw.byLab ? { label: raw.label, items: raw.byLab[lab] || [] } : raw;
  return (
    <AnimatePresence>
      {set && (
        <motion.nav
          key={raw.byLab ? `${section}-${lab}` : section}
          className="rr-chapters"
          aria-label={`${set.label} chapters`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="rr-chapters-line">
            <motion.span
              className="rr-chapters-dot"
              animate={{ left: `${((chapter + 0.5) / set.items.length) * 100}%` }}
              transition={{ type: 'spring', stiffness: 160, damping: 26 }}
            />
          </div>
          <ol>
            {set.items.map((it, i) => (
              <li key={it.top + it.bottom}>
                <button
                  type="button"
                  className={i === chapter ? 'is-active' : ''}
                  aria-current={i === chapter ? 'step' : undefined}
                  onClick={() => scrollToChapter(section, i)}
                >
                  <span>{it.top}</span>
                  <span>{it.bottom}</span>
                </button>
              </li>
            ))}
          </ol>
        </motion.nav>
      )}
    </AnimatePresence>
  );
}

/* --------------------------------------------------------------------------
   Skill labels: fixed DOM nodes, placed in 3D by the stage every frame.
   -------------------------------------------------------------------------- */
export function SkillCloud({ categories }) {
  return (
    <div className="rr-skillcloud" aria-hidden="true">
      {categories.flatMap((c) =>
        c.skills.map((s) => (
          <span
            key={`${c.id}-${s}`}
            className="rr-skill"
            data-cat={c.id}
            ref={(el) => {
              const key = `${c.id}-${s}`;
              if (el) skillLabels.set(key, el);
              else skillLabels.delete(key);
            }}
          >
            {s}
          </span>
        ))
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------
   Cursor: React Bits' Target Cursor. Corner brackets snap around links,
   buttons and fields (label from [data-cursor]), and open into a lens with a
   hint over the particle figure. Colour follows the page tone and palette.
   -------------------------------------------------------------------------- */
const selTone = (s) => s.tone;
export function Cursor() {
  const tone = useRoom(selTone);
  // Cream on ink; ink on paper and on the red sections, where the target turns cream.
  return (
    <TargetCursor
      cursorColor={tone === 'stamp' ? WHITE : INK}
      cursorColorOnTarget={paletteOf(tone).a}
    />
  );
}
