import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import ResumeModal from '../../components/ResumeModal';
import Noise from '../../components/reactbits/Noise';
import { CASES } from '../../lib/cases';
import { PROJECTS, EMAIL } from '../../lib/content';
import { useDirector, usePalette, ZoneRail, Cursor } from '../../components/room/chrome';
import { useFeedback, StatusLabel, ResumeLabel, Arrow, SoundToggle } from '../../components/room/feedback';
import { Scramble, Roll, Reveal, Lines } from '../../components/room/fx';
import Blueprint from '../../components/room/Blueprint';
import CaseStory from '../../components/room/CaseStory';
import SocialMeta from '../../components/SocialMeta';
import { PERSON, abs } from '../../lib/site';

// Same WebGL stage as the home page, showing this project's object.
const Stage = dynamic(() => import('../../components/room/Stage'), { ssr: false });

const pad = (n) => String(n).padStart(2, '0');

// Structured data: the project, who made it, and where it sits in the site.
function caseLd(c) {
  const url = abs(`/projects/${c.slug}`);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareSourceCode',
        '@id': `${url}#project`,
        name: c.title,
        headline: `${c.title}: ${c.subtitle}`,
        description: c.description,
        url,
        image: abs(`/og/${c.slug}.png`),
        codeRepository: c.codeLink,
        ...(c.liveLink ? { sameAs: c.liveLink } : {}),
        keywords: c.tools.join(', '),
        programmingLanguage: c.tools,
        author: PERSON,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: abs('/') },
          { '@type': 'ListItem', position: 2, name: 'Work', item: abs('/work') },
          { '@type': 'ListItem', position: 3, name: c.title, item: url },
        ],
      },
    ],
  };
}
const shortTitle = (slug) => PROJECTS.find((p) => p.id === slug)?.rail[1] || slug;

export async function getStaticPaths() {
  return { paths: CASES.map((c) => ({ params: { slug: c.slug } })), fallback: false };
}

export async function getStaticProps({ params }) {
  return { props: { slug: params.slug } };
}

/* Top bar for case files: brand, the four case files, résumé. */
function CaseTopBar({ index, onOpenResume }) {
  return (
    <header className="rr-top">
      <Link href="/" className="rr-pill rr-brand">
        <span className="rr-brand-mark" aria-hidden="true">[ct]</span>
        <span>Chirag Tank</span>
      </Link>

      <nav className="rr-pill rr-nav" aria-label="Case files">
        <Link href="/work" className="rr-case-back">
          <span aria-hidden="true">←</span> All work
        </Link>
        {CASES.map((c, k) => (
          <Link
            key={c.slug}
            href={`/projects/${c.slug}`}
            className={k === index ? 'is-active' : ''}
            aria-current={k === index ? 'page' : undefined}
          >
            {k === index && (
              <motion.span layoutId="rr-case-hl" className="rr-nav-hl" transition={{ type: 'spring', stiffness: 380, damping: 34 }} />
            )}
            <span className="rr-nav-num">{pad(k + 1)}</span>
            <span className="rr-nav-label">{shortTitle(c.slug)}</span>
          </Link>
        ))}
      </nav>

      <div className="rr-top-right">
        <Link href="/work" className="rr-pill rr-case-backpill">← Work</Link>
        <Link href="/contact" className="rr-pill rr-status">
          <StatusLabel />
        </Link>
        <button type="button" className="rr-pill rr-resume" onClick={onOpenResume}>
          <ResumeLabel />
        </button>
        <SoundToggle />
      </div>
    </header>
  );
}

export default function CaseFile({ slug }) {
  const [resumeOpen, setResumeOpen] = useState(false);
  const root = useRef(null);
  const index = Math.max(0, CASES.findIndex((c) => c.slug === slug));
  const c = CASES[index];
  const next = CASES[(index + 1) % CASES.length];
  const num = pad(index + 1);
  const total = pad(CASES.length);

  // Re-run the scroll director when moving between case files.
  useDirector(slug);

  useEffect(() => {
    window.__lenis?.scrollTo(0, { immediate: true });
  }, [slug]);

  // Mirror the scene tone and its colours onto the page.
  usePalette();
  useFeedback();

  return (
    <>
      <SocialMeta
        title={`${c.title}: ${c.subtitle} | Chirag Tank`}
        description={c.description}
        image={`/og/${slug}.png`}
        path={`/projects/${slug}`}
        type="article"
        jsonLd={caseLd(c)}
      />

      <div className="rr rr-case" data-tone="red" ref={root}>
        <Stage />
        <CaseTopBar index={index} onOpenResume={() => setResumeOpen(true)} />
        <ZoneRail />
        <Cursor />
        <Noise fixed opacity={0.035} fps={12} blendMode="multiply" contrast={0.5} zIndex={90} />

        <main key={slug}>
          {/* 1. Opening: title, with the project's object on its pedestal */}
          <section
            className="rr-case-hero"
            data-room
            data-scene={`c${index}`}
            data-tone="red"
            data-zone={`Case file ${num}`}
            data-section="case"
          >
            <div className="rr-wrap">
              <Scramble as="p" className="rr-kicker" text={`Case file ${num} / ${total} — ${c.subtitle}`} />
              <Lines as="h1" className="rr-h1 rr-case-title" lines={[c.title]} />
              <Reveal delay={0.15}>
                <p className="rr-body rr-case-lead">{c.description}</p>
              </Reveal>
              <Reveal delay={0.25} className="rr-actions">
                {c.liveLink && (
                  <a href={c.liveLink} target="_blank" rel="noreferrer" className="rr-btn" data-cursor="Open">
                    Open live site <Arrow />
                  </a>
                )}
                <a href={c.codeLink} target="_blank" rel="noreferrer" className="rr-btn rr-btn-ghost">
                  Source code <Arrow />
                </a>
              </Reveal>

              {c.figures.length > 0 && (
                <dl className="rr-case-figures">
                  {c.figures.map(([value, label]) => (
                    <div key={label}>
                      <dt className="rr-mono rr-faint">{label}</dt>
                      <dd>
                        <Roll text={value} />
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
            <p className="rr-case-cue rr-mono" aria-hidden="true">Scroll to open the file</p>
          </section>

          {/* 2. The product, as a scanned exhibit */}
          <section
            className="rr-case-exhibit"
            data-room
            data-scene="scatter"
            data-tone="blue"
            data-zone="Exhibit A"
            data-section="exhibit"
          >
            <div className="rr-wrap">
              <div className="rr-case-exhibit-head">
                <Scramble as="p" className="rr-kicker" text="Exhibit A — The product" />
                <p className="rr-mono rr-faint">{c.title} · screenshot</p>
              </div>
              <Reveal>
                <a href={c.liveLink || c.codeLink} target="_blank" rel="noreferrer" className="rr-screen rr-case-screen" data-cursor="Open" aria-label={`Open ${c.title}`}>
                  <Image src={c.image} alt={`${c.title} screenshot`} width={1900} height={864} sizes="(max-width: 760px) 100vw, 1760px" priority />
                  <span className="rr-screen-glow" aria-hidden="true" />
                </a>
              </Reveal>
            </div>
          </section>

          {/* 2b. A pinned scroll walkthrough, for cases that have one */}
          {c.story && <CaseStory key={slug} slug={slug} steps={c.story} />}

          {/* 3. How it is built: architecture, then problems and their fixes */}
          <section
            className="rr-case-build"
            data-room
            data-scene="scatter"
            data-tone="sky"
            data-zone="Exhibit B"
            data-section="blueprint"
          >
            <div className="rr-wrap">
              <div className="rr-case-exhibit-head">
                <Scramble as="p" className="rr-kicker" text="Exhibit B — How it's built" />
                <p className="rr-mono rr-faint">{c.title} · architecture</p>
              </div>
              <Reveal>
                <Blueprint key={slug} {...c.blueprint} />
              </Reveal>

              {c.fixes.length > 0 && (
                <div className="rr-case-fixes">
                  <Lines as="h2" className="rr-h2" lines={['Problem → fix.']} />
                  <ol>
                    {c.fixes.map((f, k) => (
                      <Reveal as="li" key={f.problem} delay={k * 0.08} className="rr-case-fix">
                        <span className="rr-case-sec rr-mono" aria-hidden="true">{pad(k + 1)}</span>
                        <div>
                          <p className="rr-case-fix-label rr-mono">Problem</p>
                          <p className="rr-case-fix-problem">{f.problem}</p>
                        </div>
                        <div>
                          <p className="rr-case-fix-label rr-mono">Fix</p>
                          <p className="rr-body">{f.fix}</p>
                          {f.result && <p className="rr-case-fix-result rr-mono">{f.result}</p>}
                        </div>
                      </Reveal>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </section>

          {/* 4. The write-up, on paper */}
          <section
            className="rr-case-doc"
            data-room
            data-scene="scatter"
            data-tone="sun"
            data-zone="The write-up"
            data-section="writeup"
          >
            <div className="rr-wrap rr-case-sheet-wrap">
              <article className="rr-case-sheet">
                <aside className="rr-case-aside">
                  <p className="rr-kicker">Record</p>
                  <dl className="rr-case-meta">
                    <div>
                      <dt className="rr-mono rr-faint">Project</dt>
                      <dd>{c.title}</dd>
                    </div>
                    <div>
                      <dt className="rr-mono rr-faint">Type</dt>
                      <dd>{c.subtitle}</dd>
                    </div>
                    <div>
                      <dt className="rr-mono rr-faint">Links</dt>
                      <dd className="rr-case-links">
                        {c.liveLink && (
                          <a href={c.liveLink} target="_blank" rel="noreferrer">Live site <Arrow /></a>
                        )}
                        <a href={c.codeLink} target="_blank" rel="noreferrer">Source <Arrow /></a>
                      </dd>
                    </div>
                  </dl>
                  <p className="rr-mono rr-faint rr-case-built">Built with</p>
                  <ul className="rr-skill-list">
                    {c.tools.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </aside>

                <div className="rr-case-body">
                  <Lines as="h2" className="rr-h2" lines={['How it works.']} />
                  {c.sections.map((s, k) => (
                    <Reveal key={s.heading} className="rr-case-para" delay={0.05}>
                      <span className="rr-case-sec rr-mono" aria-hidden="true">§ {pad(k + 1)}</span>
                      <div>
                        <h3 className="rr-h3">{s.heading}</h3>
                        <p className="rr-body">{s.text}</p>
                      </div>
                    </Reveal>
                  ))}
                </div>
              </article>
            </div>
          </section>

          {/* 5. Hand-off to the next case file */}
          <section
            className="rr-case-next"
            data-room
            data-scene="brackets"
            data-tone="stamp"
            data-zone="Next case"
            data-section="next"
          >
            <div className="rr-case-next-inner">
              <Scramble as="p" className="rr-kicker" text={`Next case file — ${pad(((index + 1) % CASES.length) + 1)} / ${total}`} />
              <Link href={`/projects/${next.slug}`} className="rr-case-next-link" data-cursor="Open">
                <span className="rr-h1">{next.title}</span>
                <span className="rr-case-next-arrow" aria-hidden="true">→</span>
              </Link>
              <p className="rr-mono rr-faint">{next.subtitle}</p>
              <div className="rr-actions rr-case-next-actions">
                <Link href="/work" className="rr-btn rr-btn-ghost">All work</Link>
                <a href={`mailto:${EMAIL}`} className="rr-btn rr-btn-ghost">Email me</a>
              </div>
            </div>
            <footer className="rr-footer rr-wrap">
              <span>© {new Date().getFullYear()} Chirag Tank</span>
              <Link href="/">Back to the reading room</Link>
            </footer>
          </section>
        </main>
      </div>

      <ResumeModal isOpen={resumeOpen} onClose={() => setResumeOpen(false)} />
    </>
  );
}
