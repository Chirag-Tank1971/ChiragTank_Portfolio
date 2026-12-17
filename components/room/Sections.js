import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { roomStore, labBoxes } from '../../lib/roomStore';
import { LAB_REGIONS, LAB_RECORD, LABS, labById } from '../../lib/lab';
import { EMAIL, PHONE, SOCIALS, STATS, SKILLS, SKILL_BLURBS, JOURNEY, PROJECTS } from '../../lib/content';
import { Scramble, Roll, Reveal, Lines } from './fx';
import { useRoom, scrollToId, scrollToChapter } from './chrome';
import ContactForm from './ContactForm';
import StickerName from './StickerName';
import { Arrow } from './feedback';
import JourneyDesk from './JourneyDesk';
import { DissolveText } from './Dissolve';
import DrawPad from './DrawPad';
import StickerRain from './StickerRain';
import { sfx } from '../../lib/sfx';

const ease = [0.16, 1, 0.3, 1];
const selChapter = (s) => s.chapter;
const selSection = (s) => s.section;

function LocalTime() {
  const [t, setT] = useState('');
  useEffect(() => {
    const fmt = () =>
      setT(
        new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date())
      );
    fmt();
    const id = setInterval(fmt, 30000);
    return () => clearInterval(id);
  }, []);
  return <time>{t || '--:--'} IST</time>;
}

/* ------------------------------------------------------------------ Intro */
export function Intro({ onOpenResume }) {
  return (
    <section
      id="intro"
      className="rr-section rr-intro"
      data-room
      data-scene="portrait"
      data-tone="red"
      data-zone="Front desk"
      data-section="intro"
    >
      <div className="rr-wrap rr-intro-grid">
        <div className="rr-intro-copy">
          <Scramble as="p" className="rr-kicker" text="Full-stack developer · OCR & vision-language models" />
          <Lines
            as="h1"
            className="rr-h1 rr-h1-stickers"
            lines={[<span key="name"><StickerName /> —</span>, 'teaching machines', 'to read old records.']}
          />
          <p className="rr-stk-hint">
            <span className="rr-stk-hint-hover">↑ Move over my name</span>
            <span className="rr-stk-hint-touch">↑ Tap my name</span>
          </p>
          <DrawPad />
          <p className="rr-script" lang="hi">चिराग टंक</p>
          <Reveal delay={0.35}>
            <p className="rr-lede">
              I build web platforms in MERN, ASP.NET Core and Python, and I turn scanned Hindi, Urdu and Kaithi
              government records into searchable text.
            </p>
          </Reveal>
          <Reveal delay={0.5} className="rr-actions">
            <a href="#work" className="rr-btn" data-cursor="View" onClick={(e) => { e.preventDefault(); scrollToId('work'); }}>
              See the work
            </a>
            <button type="button" className="rr-btn rr-btn-ghost" onClick={onOpenResume}>
              Résumé
            </button>
          </Reveal>
        </div>
      </div>

      <div className="rr-wrap rr-intro-meta">
        <dl>
          <div><dt>Role</dt><dd>Full Stack Developer, Mintergraph</dd></div>
          <div><dt>Based in</dt><dd>Jaipur, Rajasthan</dd></div>
          <div><dt>Local time</dt><dd><LocalTime /></dd></div>
        </dl>
        <a href="#about" className="rr-scrollhint" onClick={(e) => { e.preventDefault(); scrollToId('about'); }}>
          <span className="rr-scrollhint-line" aria-hidden="true" />
          Scroll to enter the archive
        </a>
      </div>
    </section>
  );
}

/* ----------------------------------------- Approach: fly through the frames */
export function Approach() {
  const ref = useRef(null);
  return (
    <div
      ref={ref}
      className="rr-approach"
      data-room
      data-scene="scatter"
      data-tone="red"
      data-zone="Corridor"
      data-section="approach"
    >
      <div className="rr-approach-pin">
        <StickerRain target={ref} />
        <div className="rr-approach-copy">
          <Scramble as="p" className="rr-approach-line" text="Good ideas are easy." duration={1100} />
          <Scramble as="p" className="rr-approach-line rr-dim" text="Shipping them is the work." duration={1300} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ About */
export function About() {
  return (
    <section
      id="about"
      className="rr-section rr-about"
      data-room
      data-scene="about"
      data-tone="blue"
      data-zone="Reading room"
      data-section="about"
    >
      <div className="rr-wrap">
        <div className="rr-col">
          <Scramble as="p" className="rr-kicker" text="02 — About" />
          <Lines lines={["I'm a developer", 'who ships, and reads.']} className="rr-h2" />
          <Reveal>
            <p className="rr-body">
              I am a full-stack developer based in Jaipur. At Mintergraph I evaluate, fine-tune and deploy OCR and
              vision-language models on NVIDIA GPU hardware to digitise government records in Hindi, Urdu and Kaithi.
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="rr-body">
              Before that I built web platforms across HR tech, ed-tech and social media, and wired LLM APIs into task
              classification and routing. I finish my MCA in 2026 and I am open to remote work and relocation.
            </p>
          </Reveal>

          <dl className="rr-stats">
            {STATS.map((s, i) => (
              <div key={s.label}>
                <dt><Roll text={s.value} delay={i * 120} /></dt>
                <dd>{s.label}</dd>
              </div>
            ))}
          </dl>

          <p className="rr-mono rr-worked">
            <span className="rr-faint">Worked with</span> Mintergraph, Myna Solutions, Pratham Software
          </p>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- Skills */
export function Skills() {
  const chapter = useRoom(selChapter);
  const section = useRoom(selSection);
  const idx = section === 'skills' ? Math.min(chapter, SKILLS.length - 1) : 0;
  const cat = SKILLS[idx];

  useEffect(() => {
    roomStore.set({ skillFocus: section === 'skills' ? cat.id : null });
  }, [section, cat.id]);

  // On phones the categories are one swipeable row: keep the active one in view.
  const cats = useRef(null);
  useEffect(() => {
    const row = cats.current;
    const on = row?.children[idx];
    if (!row || !on || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' });
  }, [idx]);

  return (
    <section
      id="skills"
      className="rr-pinned rr-skills"
      style={{ height: `${SKILLS.length * 60 + 40}vh` }}
      data-room
      data-chapters={SKILLS.length}
      data-prefix="s"
      data-tone="sun"
      data-zone="The index"
      data-section="skills"
    >
      <div className="rr-pin">
        <div className="rr-wrap rr-skills-grid">
          <div className="rr-skills-head">
            <Scramble as="p" className="rr-kicker" text="03 — Skills" />
            <Lines lines={['The index.', 'What I work with.']} className="rr-h2" />
            <div className="rr-cats" ref={cats} role="tablist" aria-label="Skill categories">
              {SKILLS.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={i === idx}
                  className={`rr-cat ${i === idx ? 'is-active' : ''}`}
                  onClick={() => scrollToChapter('skills', i)}
                >
                  {c.title}
                </button>
              ))}
            </div>
          </div>

          <div className="rr-skills-detail" role="tabpanel" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
                transition={{ duration: 0.55, ease }}
              >
                <p className="rr-mono rr-faint">{String(cat.skills.length).padStart(2, '0')} technologies</p>
                <Scramble as="h3" className="rr-h3" text={cat.title} trigger />
                <p className="rr-body">{SKILL_BLURBS[cat.id]}</p>
                <ul className="rr-skill-list">
                  {cat.skills.map((s) => <li key={s}>{s}</li>)}
                </ul>
              </motion.div>
            </AnimatePresence>
            <p className="rr-hint">Keep scrolling: each stop is one shelf of the index.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Journey */
export function Journey() {
  const chapter = useRoom(selChapter);
  const section = useRoom(selSection);
  const i = section === 'journey' ? Math.min(chapter, JOURNEY.length - 1) : 0;
  const m = JOURNEY[i];
  const next = JOURNEY[i + 1];
  // The cards can be thrown anywhere inside the pinned screen.
  const pin = useRef(null);

  return (
    <section
      id="journey"
      className="rr-pinned rr-journey"
      style={{ height: `${JOURNEY.length * 90 + 20}vh` }}
      data-room
      data-chapters={JOURNEY.length}
      data-prefix="j"
      data-tone="green"
      data-zone="The stacks"
      data-section="journey"
    >
      <div className="rr-pin" ref={pin}>
        <div className="rr-wrap rr-chapter">
          <Scramble as="p" className="rr-kicker" text="04 — Journey" />
          <h2 className="rr-sr">
            {m.period}: {m.role}, {m.org}
          </h2>
          <JourneyDesk items={JOURNEY} current={i} bounds={pin} onPick={(k) => scrollToChapter('journey', k)} />
          {next && (
            <button type="button" className="rr-next" onClick={() => scrollToChapter('journey', i + 1)}>
              Next: {next.org} ↓
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- Lab */
// Tabs of step-by-step demos (lib/lab.js LABS). Scrolling steps through the
// open lab; each step has its own particle shape (`${prefix}${step}`).
// Document OCR: the page is drawn by the particles (shape d0) and the
// detection boxes are DOM nodes the stage pins onto its regions every frame.
const READ_MS = 620;

// Where the lab's particle figure sits on screen (Stage LAYOUT: x 1.75 at
// depth 7, fov 40; phones centre it higher up).
function labFigure() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w < 760) return [w * 0.5, h * 0.31];
  const halfH = 7 * Math.tan((20 * Math.PI) / 180);
  const ndcX = 1.75 / (halfH * (w / h));
  return [(0.5 + ndcX / 2) * w, h * 0.53];
}

function LabConsole({ step, read }) {
  if (step === 0) {
    return (
      <dl className="rr-lab-kv">
        <div><dt>input</dt><dd>1 scanned page</dd></div>
        <div><dt>scripts</dt><dd>Devanagari, Urdu (Naskh)</dd></div>
        <div><dt>marks</dt><dd>seal, signature</dd></div>
        <div><dt>status</dt><dd className="rr-lab-wait">waiting for detection</dd></div>
      </dl>
    );
  }
  if (step === 1) {
    return (
      <ol className="rr-lab-rows">
        {LAB_REGIONS.map((r, k) => (
          <li key={r.id} style={{ animationDelay: `${k * 90}ms` }}>
            <span className="rr-lab-id">{r.id}</span>
            <span>{r.kind}</span>
            <span className="rr-faint">{r.text ? r.lang : 'image'}</span>
          </li>
        ))}
      </ol>
    );
  }
  if (step === 2) {
    return (
      <ol className="rr-lab-rows rr-lab-read">
        {LAB_REGIONS.map((r, k) => (
          <li key={r.id} className={k < read ? 'is-done' : k === read ? 'is-now' : ''}>
            <span className="rr-lab-id">{r.id}</span>
            {k < read ? (
              r.text ? (
                <span lang={r.lang} dir={r.lang === 'ur' ? 'rtl' : undefined} className="rr-lab-text">{r.text}</span>
              ) : (
                <span className="rr-faint">[{r.kind} detected]</span>
              )
            ) : (
              <span className="rr-faint">{k === read ? 'reading…' : 'queued'}</span>
            )}
          </li>
        ))}
      </ol>
    );
  }
  return (
    <pre className="rr-lab-json" aria-label="Structured record">
      <span className="rr-faint">{'{'}</span>
      {LAB_RECORD.map(([k, v], i) => (
        <span key={k} className="rr-lab-json-row" style={{ animationDelay: `${i * 70}ms` }}>
          {'  '}<span className="rr-lab-key">&quot;{k}&quot;</span>: {typeof v === 'string'
            ? <span className="rr-lab-str">&quot;{v}&quot;</span>
            : <span className="rr-lab-num">{String(v)}</span>}
          {i < LAB_RECORD.length - 1 ? ',' : ''}
        </span>
      ))}
      <span className="rr-faint">{'}'}</span>
    </pre>
  );
}

/* Output panel for the project labs: key/values, a log, or a JSON result. */
function StepConsole({ out }) {
  if (out.kv) {
    return (
      <dl className="rr-lab-kv">
        {out.kv.map(([k, v]) => (
          <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
    );
  }
  if (out.log) {
    return (
      <ol className="rr-lab-rows rr-lab-log">
        {out.log.map(([tag, text, meta], k) => (
          <li key={tag + text} style={{ animationDelay: `${k * 260}ms` }}>
            <span className="rr-lab-id">{tag}</span>
            <span>{text}</span>
            <span className="rr-faint">{meta}</span>
          </li>
        ))}
      </ol>
    );
  }
  return (
    <pre className="rr-lab-json" aria-label="Result">
      <span className="rr-faint">{'{'}</span>
      {out.json.map(([k, v], i) => (
        <span key={k} className="rr-lab-json-row" style={{ animationDelay: `${i * 70}ms` }}>
          {'  '}<span className="rr-lab-key">&quot;{k}&quot;</span>: {typeof v === 'string'
            ? <span className="rr-lab-str">&quot;{v}&quot;</span>
            : <span className="rr-lab-num">{String(v)}</span>}
          {i < out.json.length - 1 ? ',' : ''}
        </span>
      ))}
      <span className="rr-faint">{'}'}</span>
    </pre>
  );
}

const selLab = (s) => s.lab;

export function Lab() {
  const chapter = useRoom(selChapter);
  const section = useRoom(selSection);
  const labId = useRoom(selLab);
  const reduce = useReducedMotion();
  const lab = labById(labId);
  const ocr = lab.id === 'ocr';
  const active = section === 'lab';
  const step = active ? Math.min(chapter, lab.steps.length - 1) : 0;
  const [reading, setReading] = useState(0);

  // OCR stage 3 reads the regions one after another.
  useEffect(() => {
    if (!ocr || !active || step !== 2) return undefined;
    let n = 0;
    const id = setInterval(() => {
      n += 1;
      setReading(n);
      if (n >= LAB_REGIONS.length) clearInterval(id);
    }, reduce ? 40 : READ_MS);
    return () => {
      clearInterval(id);
      setReading(0);
    };
  }, [ocr, active, step, reduce]);

  // A new tab changes the section's shape prefix and height: let the scroll
  // director re-read it.
  useEffect(() => {
    window.dispatchEvent(new Event('scroll'));
  }, [labId]);

  const openLab = (id) => {
    if (id === labId) return;
    roomStore.set({ lab: id });
    requestAnimationFrame(() => scrollToChapter('lab', 0));
  };

  const read = step > 2 ? LAB_REGIONS.length : step === 2 ? reading : 0;
  const s = lab.steps[step];
  const total = String(lab.steps.length).padStart(2, '0');

  return (
    <section
      id="lab"
      className="rr-pinned rr-lab"
      style={{ height: `${lab.steps.length * 90 + 20}vh` }}
      data-room
      data-chapters={lab.steps.length}
      data-prefix={lab.prefix}
      data-tone="sky"
      data-zone="The lab"
      data-section="lab"
    >
      <div className="rr-pin">
        <div className="rr-wrap rr-lab-grid">
          <div className="rr-lab-copy">
            <Scramble as="p" className="rr-kicker" text="05 — The lab" />
            <div className="rr-lab-tabs" role="tablist" aria-label="Labs">
              {LABS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  role="tab"
                  aria-selected={l.id === lab.id}
                  className={`rr-lab-tab ${l.id === lab.id ? 'is-active' : ''}`}
                  onClick={() => openLab(l.id)}
                >
                  {l.tab}
                </button>
              ))}
            </div>
            <Lines key={lab.id} lines={lab.title} className="rr-h2 rr-lab-title" trigger={active} />

            <ol className="rr-lab-steps" aria-label="Steps">
              {lab.steps.map((st, k) => (
                <li key={st.title}>
                  <button
                    type="button"
                    className={k === step ? 'is-active' : k < step ? 'is-past' : ''}
                    aria-current={k === step ? 'step' : undefined}
                    onClick={() => scrollToChapter('lab', k)}
                  >
                    <span className="rr-mono">{String(k + 1).padStart(2, '0')}</span>
                    {st.title}
                  </button>
                </li>
              ))}
            </ol>

            {/* The old step's text crumbles into dots that fly into the figure. */}
            <DissolveText text={s.text} className="rr-body rr-lab-desc" target={labFigure} />

            <div className="rr-lab-console" aria-live="polite">
              <p className="rr-lab-console-head rr-mono">
                <span>{lab.panel}</span>
                <span className="rr-faint">step {String(step + 1).padStart(2, '0')} / {total}</span>
              </p>
              {ocr ? <LabConsole step={step} read={read} /> : <StepConsole key={`${lab.id}-${step}`} out={s.out} />}
            </div>

            <p className="rr-mono rr-faint rr-lab-note">{lab.note}</p>
          </div>
        </div>
      </div>

      {/* OCR detection boxes, pinned onto the particle page by the stage. */}
      {ocr && (
        <div className="rr-lab-boxes" aria-hidden="true">
          {LAB_REGIONS.map((r, k) => (
            <div
              key={r.id}
              className={`rr-lab-box rr-lab-box-${r.kind} ${step >= 1 ? 'is-found' : ''} ${step === 2 && k < read ? 'is-read' : ''} ${step === 2 && k === read ? 'is-reading' : ''}`}
              style={{ transitionDelay: step === 1 ? `${k * 90}ms` : '0ms' }}
              ref={(el) => {
                if (el) labBoxes.set(k, el);
                else labBoxes.delete(k);
              }}
            >
              <span className="rr-lab-tag">{r.id} · {r.kind}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------- Work */
export function Work() {
  const chapter = useRoom(selChapter);
  const section = useRoom(selSection);
  const reduce = useReducedMotion();
  const i = section === 'work' ? Math.min(chapter, PROJECTS.length - 1) : 0;
  const p = PROJECTS[i];
  // Projects alternate: the card swaps sides each chapter and slides across,
  // while the particle object crosses the other way (see Stage LAYOUT).
  const side = i % 2 === 0 ? 'left' : 'right';
  const slide = { duration: reduce ? 0 : 1.05, ease };
  const tilt = side === 'left' ? 1 : -1;

  return (
    <section
      id="work"
      className="rr-pinned rr-work"
      style={{ height: `${PROJECTS.length * 100 + 20}vh` }}
      data-room
      data-chapters={PROJECTS.length}
      data-prefix="p"
      data-tone="red"
      data-zone="Projection room"
      data-section="work"
    >
      <div className="rr-pin">
        <div className="rr-wrap rr-work-grid" data-side={side}>
          <motion.div layout="position" transition={slide} className="rr-work-label">
            <Scramble as="p" className="rr-kicker" text="06 — Selected work" />
            <p className="rr-work-count rr-mono">
              <Roll key={i} text={String(i + 1).padStart(2, '0')} trigger /> / {String(PROJECTS.length).padStart(2, '0')}
            </p>
          </motion.div>

          <motion.div layout="position" transition={slide} className="rr-project-slot">
          <AnimatePresence mode="wait" initial={false}>
            <motion.article
              key={p.id}
              className="rr-project"
              style={{ transformOrigin: side === 'left' ? 'left center' : 'right center' }}
              initial={reduce ? false : { opacity: 0, rotateY: 22 * tilt, scale: 0.94, filter: 'blur(10px)' }}
              animate={{ opacity: 1, rotateY: 0, scale: 1, filter: 'blur(0px)' }}
              exit={{
                opacity: 0,
                rotateY: -18 * tilt,
                scale: 0.94,
                filter: 'blur(10px)',
                transition: { duration: reduce ? 0 : 0.4, ease: [0.4, 0, 1, 1] },
              }}
              transition={{ duration: reduce ? 0 : 0.75, ease }}
            >
              <Link href={p.link} className="rr-screen" data-cursor="Read" aria-label={`${p.title} case study`}>
                <Image src={p.image} alt={`${p.title} screenshot`} width={1400} height={640} />
                <span className="rr-screen-glow" aria-hidden="true" />
              </Link>
              {/* Compact under the image on desktop: title and buttons share a row. */}
              <div className="rr-project-info">
                <p className="rr-mono rr-faint rr-project-kind">{p.kind}</p>
                <h2 className="rr-h2 rr-project-title">{p.title}</h2>
                <p className="rr-body">{p.description}</p>
                <p className="rr-mono rr-stack">{p.tags.join(' / ')}</p>
                <div className="rr-actions">
                  <Link href={p.link} className="rr-btn" data-cursor="Read">Read case study</Link>
                  <a href={p.liveLink} target="_blank" rel="noreferrer" className="rr-btn rr-btn-ghost">Live site <Arrow /></a>
                  <a href={p.codeLink} target="_blank" rel="noreferrer" className="rr-btn rr-btn-ghost">Source <Arrow /></a>
                </div>
              </div>
            </motion.article>
          </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Contact */
export function Contact({ onOpenResume }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      sfx.stamp();
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };
  const [user, domain] = EMAIL.split('@');

  return (
    <section
      id="contact"
      className="rr-section rr-contact"
      data-room
      data-scene="brackets"
      data-tone="stamp"
      data-zone="Post room"
      data-section="contact"
    >
      <div className="rr-contact-hero">
        <Scramble as="p" className="rr-kicker" text="07 — Contact" />
        <Lines lines={['Have a record to read', 'or a product to build?']} className="rr-h1 rr-center" />
        <Reveal>
          <p className="rr-lede rr-center">
            I am looking for full-time full-stack roles, remote or with relocation. Email is the quickest way to reach me.
          </p>
        </Reveal>
        <Reveal delay={0.15} className="rr-email-row">
          <span className="rr-email-wrap">
            <a href={`mailto:${EMAIL}`} className="rr-email" data-cursor="Write">
              {user}
              <wbr />
              <span className="rr-at">@</span>
              {domain}
            </a>
            {/* A rubber stamp lands on the address when it is copied. */}
            <AnimatePresence>
              {copied && (
                <motion.span
                  key="stamp"
                  className="rr-copy-stamp"
                  aria-hidden="true"
                  initial={{ opacity: 0, scale: 2.2, rotate: -22 }}
                  animate={{ opacity: 1, scale: 1, rotate: -9 }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.25 } }}
                  transition={{ type: 'spring', stiffness: 700, damping: 26, mass: 0.6 }}
                >
                  Copied
                </motion.span>
              )}
            </AnimatePresence>
          </span>
          <button type="button" className="rr-pill rr-copy" onClick={copy} aria-live="polite">
            {copied ? 'Copied ✓' : 'Copy email'}
          </button>
        </Reveal>
        <Reveal delay={0.25} className="rr-links">
          {SOCIALS.map((s) => (
            <a key={s.name} href={s.url} target="_blank" rel="noreferrer" className="rr-pill">{s.name} <Arrow /></a>
          ))}
          <a href={`tel:${PHONE.replace(/-/g, '')}`} className="rr-pill">{PHONE}</a>
          <button type="button" className="rr-pill" onClick={onOpenResume}>Résumé <Arrow /></button>
        </Reveal>
      </div>

      <div className="rr-wrap rr-form-block">
        <div>
          <h3 className="rr-h3">Or leave a message.</h3>
          <p className="rr-body">It comes straight to my inbox and I reply by email.</p>
        </div>
        <ContactForm />
      </div>

      <footer className="rr-wrap rr-footer">
        <span>© {new Date().getFullYear()} Chirag Tank</span>
        <span>Jaipur, Rajasthan · Remote or relocation</span>
        <a href="#intro" onClick={(e) => { e.preventDefault(); scrollToId('intro'); }}>Back to top ↑</a>
      </footer>
    </section>
  );
}
