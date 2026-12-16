import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

// Glyphs the scramble cycles through: Latin, digits, Devanagari and Urdu,
// like an OCR engine trying candidates before it settles.
const GLYPHS = 'ABCDEFGHKLMNPRSTUVXYZ0123456789#%&*+<>/अकखगचजटडतदनपबमयरलवसहکگلمنہیبپتسش';

function useInView(ref, { once = true, margin = '0px 0px -12% 0px' } = {}) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          if (once) io.disconnect();
        } else if (!once) setInView(false);
      },
      { rootMargin: margin }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, once, margin]);
  return inView;
}

/* Text that "reads itself": random glyphs resolve left to right. */
export function Scramble({ text, as: Tag = 'span', className, duration = 900, trigger }) {
  const ref = useRef(null);
  const inView = useInView(ref);
  const reduce = useReducedMotion();
  const [out, setOut] = useState(null); // null = show the real text
  const active = trigger === undefined ? inView : trigger;

  useEffect(() => {
    if (!active || reduce) return;
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const settled = Math.floor(t * text.length);
      let s = '';
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (i < settled || ch === ' ') s += ch;
        else s += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      setOut(t < 1 ? s : null);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, text, duration, reduce]);

  return (
    <Tag ref={ref} className={className} aria-label={text}>
      <span aria-hidden="true">{out ?? text}</span>
    </Tag>
  );
}

/* Characters slide up into place, one after another (years, big numbers). */
export function Roll({ text, className, delay = 0, trigger }) {
  const ref = useRef(null);
  const inView = useInView(ref);
  const active = trigger === undefined ? inView : trigger;
  return (
    <span ref={ref} className={`rr-roll ${active ? 'is-in' : ''} ${className || ''}`} aria-label={text}>
      {text.split('').map((c, i) => (
        <span key={i} className="rr-roll-mask" aria-hidden="true">
          <span style={{ transitionDelay: `${delay + i * 45}ms` }}>{c === ' ' ? ' ' : c}</span>
        </span>
      ))}
    </span>
  );
}

/* Blur-and-rise entrance for body copy. */
export function Reveal({ children, delay = 0, className, as = 'div' }) {
  const reduce = useReducedMotion();
  const M = motion[as];
  return (
    <M
      className={className}
      initial={reduce ? false : { opacity: 0, y: 14, filter: 'blur(6px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      transition={{ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </M>
  );
}

/* Headline lines that rise from behind a mask. `trigger` (optional) replaces
   the in-view check, for headings inside pinned sections. */
export function Lines({ lines, as: Tag = 'h2', className, trigger }) {
  const ref = useRef(null);
  const inView = useInView(ref);
  const shown = trigger === undefined ? inView : trigger;
  return (
    <Tag ref={ref} className={`rr-lines ${shown ? 'is-in' : ''} ${className || ''}`}>
      {lines.map((l, i) => (
        <span key={i} className="rr-line-mask">
          <span className={`rr-line ${i > 0 ? 'rr-dim' : ''}`} style={{ transitionDelay: `${i * 90}ms` }}>
            {l}
          </span>
        </span>
      ))}
    </Tag>
  );
}
