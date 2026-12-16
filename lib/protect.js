import { useEffect } from 'react';

/* --------------------------------------------------------------------------
   Copy protection. Makes casual copying and peeking hard; it cannot stop a
   determined person (view-source:, DevTools from the browser menu, turning
   JavaScript off), because the browser has to receive the page to show it.
   Search engines are unaffected: they read the HTML directly.

   Form fields stay fully usable, and the "Copy email" button still works
   (it writes to the clipboard directly, not through a copy event).
   -------------------------------------------------------------------------- */

const editable = (t) => !!t?.closest?.('input, textarea, select, [contenteditable="true"]');

export function useProtect() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return; // keep DevTools usable while developing

    const block = (e) => {
      if (!editable(e.target)) e.preventDefault();
    };

    const onKey = (e) => {
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      const devtools =
        k === 'f12' ||
        (mod && e.shiftKey && ['i', 'j', 'c', 'k'].includes(k)) || // Chrome/Edge/Firefox DevTools panels
        (e.metaKey && e.altKey && ['i', 'j', 'c', 'u'].includes(k)); // the Mac versions
      const page = mod && !e.shiftKey && ['u', 's', 'p'].includes(k); // view source, save, print
      // Select-all and copy are only blocked outside form fields.
      const text = mod && !e.shiftKey && ['a', 'c', 'x'].includes(k) && !editable(e.target);
      if (devtools || page || text) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener('contextmenu', block);
    document.addEventListener('copy', block);
    document.addEventListener('cut', block);
    document.addEventListener('dragstart', block);
    document.addEventListener('selectstart', block);
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('contextmenu', block);
      document.removeEventListener('copy', block);
      document.removeEventListener('cut', block);
      document.removeEventListener('dragstart', block);
      document.removeEventListener('selectstart', block);
      window.removeEventListener('keydown', onKey, true);
    };
  }, []);
}
