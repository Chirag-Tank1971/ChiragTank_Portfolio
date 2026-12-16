import { useEffect } from 'react';

/* --------------------------------------------------------------------------
   Small feedback touches shared by every page:
   - an ink burst of accent dots where a button or pill is pressed
   - a tiny vibration on phones that support it
   - primary buttons lean toward the mouse (magnetic)
   Everything is off for reduced motion. The press squish and arrow nudges
   are plain CSS (room.css, "feedback touches").
   -------------------------------------------------------------------------- */
const PRESSABLE = '.rr-btn, .rr-pill, .rr-cat, .rr-lab-steps button';
const MAGNET = '.rr-btn, [data-magnet]';
const DOTS = 8;

function burst(x, y) {
  const host = document.querySelector('.rr') || document.body;
  const el = document.createElement('span');
  el.className = 'rr-burst';
  el.setAttribute('aria-hidden', 'true');
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  for (let i = 0; i < DOTS; i++) {
    const d = document.createElement('i');
    d.style.setProperty('--a', `${(360 / DOTS) * i + Math.random() * 20}deg`);
    d.style.setProperty('--r', `${18 + Math.random() * 10}px`);
    el.appendChild(d);
  }
  host.appendChild(el);
  setTimeout(() => el.remove(), 600);
}

/* An outbound arrow that nudges up-right when its link is hovered. */
export function Arrow() {
  return (
    <span className="rr-arr" aria-hidden="true">
      ↗
    </span>
  );
}

/* The "open to roles" pill's inside: the line slides to "Say hello" on hover. */
export function StatusLabel() {
  return (
    <>
      <span className="rr-dot" aria-hidden="true" />
      <span className="rr-swap">
        <span className="rr-swap-a">Open to full-time roles</span>
        <span className="rr-swap-b" aria-hidden="true">Say hello →</span>
      </span>
    </>
  );
}

/* The Résumé pill's inside: a little stack of pages that lifts on hover. */
export function ResumeLabel() {
  return (
    <>
      <svg className="rr-doc" viewBox="0 0 14 16" width="12" height="14" aria-hidden="true">
        <rect className="rr-doc-back" x="3" y="1" width="10" height="13" rx="1.5" />
        <g className="rr-doc-front">
          <rect x="1" y="2.5" width="10" height="13" rx="1.5" />
          <path d="M3.5 6.5h5M3.5 9h5M3.5 11.5h3" />
        </g>
      </svg>
      Résumé
    </>
  );
}

export function useFeedback() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let magnet = null;

    const release = () => {
      if (!magnet) return;
      magnet.style.removeProperty('--mx');
      magnet.style.removeProperty('--my');
      magnet = null;
    };

    const onDown = (e) => {
      const t = e.target.closest?.(PRESSABLE);
      if (!t || t.disabled || reduce.matches) return;
      burst(e.clientX, e.clientY);
      if (e.pointerType === 'touch') navigator.vibrate?.(8);
    };

    const onMove = (e) => {
      if (e.pointerType !== 'mouse' || reduce.matches) return release();
      const t = e.target.closest?.(MAGNET);
      if (t !== magnet) release();
      if (!t) return;
      magnet = t;
      const r = t.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      t.style.setProperty('--mx', `${(dx * 0.22).toFixed(1)}px`);
      t.style.setProperty('--my', `${(dy * 0.32).toFixed(1)}px`);
    };

    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', release);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', release);
      release();
    };
  }, []);
}
