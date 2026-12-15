import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { roomStore } from '../../lib/roomStore';
import { EMAIL, PHONE, SOCIALS, STATS, SKILLS, SKILL_BLURBS, JOURNEY, PROJECTS } from '../../lib/content';
import { Scramble, Roll, Reveal, Lines } from './fx';
import { useRoom, scrollToId, scrollToChapter } from './chrome';
import ContactForm from './ContactForm';

// React Bits "Dither Veil" (WebGL via ogl): client-only and code-split.
const DitherVeil = dynamic(() => import('../reactbits/DitherVeil'), { ssr: false });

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
      data-tone="ink"
      data-zone="Front desk"
      data-section="intro"
    >
      <div className="rr-wrap rr-intro-grid">
        <div className="rr-intro-copy">
          <Scramble as="p" className="rr-kicker" text="Full-stack developer · OCR & vision-language models" />
          <Lines as="h1" className="rr-h1" lines={['Chirag Tank —', 'teaching machines', 'to read old records.']} />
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
  return (
    <div
      className="rr-approach"
      data-room
      data-scene="scatter"
      data-tone="ink"
      data-zone="Corridor"
      data-section="approach"
    >
      <div className="rr-approach-pin">
        <Scramble as="p" className="rr-approach-line" text="Good ideas are easy." duration={1100} />
        <Scramble as="p" className="rr-approach-line rr-dim" text="Shipping them is the work." duration={1300} />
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
      data-tone="paper"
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

  return (
    <section
      id="skills"
      className="rr-pinned rr-skills"
      style={{ height: `${SKILLS.length * 60 + 40}vh` }}
      data-room
      data-chapters={SKILLS.length}
      data-prefix="s"
      data-tone="paper"
      data-zone="The index"
      data-section="skills"
    >
      <div className="rr-pin">
        <div className="rr-wrap rr-skills-grid">
          <div className="rr-skills-head">
            <Scramble as="p" className="rr-kicker" text="03 — Skills" />
            <Lines lines={['The index.', 'What I work with.']} className="rr-h2" />
            <div className="rr-cats" role="tablist" aria-label="Skill categories">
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

  return (
    <section
      id="journey"
      className="rr-pinned rr-journey"
      style={{ height: `${JOURNEY.length * 90 + 20}vh` }}
      data-room
      data-chapters={JOURNEY.length}
      data-prefix="j"
      data-tone="paper"
      data-zone="The stacks"
      data-section="journey"
    >
      <div className="rr-pin">
        <div className="rr-wrap rr-chapter">
          <Scramble as="p" className="rr-kicker" text="04 — Journey" />
          <AnimatePresence mode="wait">
            <motion.article
              key={i}
              className="rr-chapter-body"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, filter: 'blur(6px)', y: -8 }}
              transition={{ duration: 0.4, ease }}
            >
              <h2 className="rr-year">
                <Roll text={m.period} trigger />
              </h2>
              <Scramble as="p" className="rr-mono rr-role" text={m.role} trigger duration={800} />
              <motion.div
                initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.8, delay: 0.25, ease }}
              >
                <h3 className="rr-h3">{m.org}</h3>
                <p className="rr-mono rr-faint">{m.place}</p>
                <p className="rr-body rr-summary">{m.summary}</p>
                {m.points.length > 0 && (
                  <ul className="rr-points">
                    {m.points.map((p) => <li key={p}>{p}</li>)}
                  </ul>
                )}
              </motion.div>
            </motion.article>
          </AnimatePresence>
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
      data-tone="ink"
      data-zone="Projection room"
      data-section="work"
    >
      <div className="rr-pin">
        <div className="rr-wrap rr-work-grid" data-side={side}>
          <motion.div layout="position" transition={slide} className="rr-work-label">
            <Scramble as="p" className="rr-kicker" text="05 — Selected work" />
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
                {/* The screenshot as a 1-bit "scan"; the cursor restores it. */}
                <DitherVeil src={p.image} className="rr-veil" />
                <span className="rr-veil-tag rr-mono" aria-hidden="true">Scan · hover to restore</span>
                <span className="rr-screen-glow" aria-hidden="true" />
              </Link>
              <p className="rr-mono rr-faint">{p.kind}</p>
              <h2 className="rr-h2 rr-project-title">{p.title}</h2>
              <p className="rr-body">{p.description}</p>
              <p className="rr-mono rr-stack">{p.tags.join(' / ')}</p>
              <div className="rr-actions">
                <Link href={p.link} className="rr-btn" data-cursor="Read">Read case study</Link>
                <a href={p.liveLink} target="_blank" rel="noreferrer" className="rr-btn rr-btn-ghost">Live site ↗</a>
                <a href={p.codeLink} target="_blank" rel="noreferrer" className="rr-btn rr-btn-ghost">Source ↗</a>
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
      data-tone="ink"
      data-zone="Post room"
      data-section="contact"
    >
      <div className="rr-contact-hero">
        <Scramble as="p" className="rr-kicker" text="06 — Contact" />
        <Lines lines={['Have a record to read', 'or a product to build?']} className="rr-h1 rr-center" />
        <Reveal>
          <p className="rr-lede rr-center">
            I am looking for full-time full-stack roles, remote or with relocation. Email is the quickest way to reach me.
          </p>
        </Reveal>
        <Reveal delay={0.15} className="rr-email-row">
          <a href={`mailto:${EMAIL}`} className="rr-email" data-cursor="Write">
            {user}<span className="rr-at">@</span>{domain}
          </a>
          <button type="button" className="rr-pill rr-copy" onClick={copy} aria-live="polite">
            {copied ? 'Copied ✓' : 'Copy email'}
          </button>
        </Reveal>
        <Reveal delay={0.25} className="rr-links">
          {SOCIALS.map((s) => (
            <a key={s.name} href={s.url} target="_blank" rel="noreferrer" className="rr-pill">{s.name} ↗</a>
          ))}
          <a href={`tel:${PHONE.replace(/-/g, '')}`} className="rr-pill">{PHONE}</a>
          <button type="button" className="rr-pill" onClick={onOpenResume}>Résumé ↗</button>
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
