import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { roomStore } from '../lib/roomStore';

/* ---------- résumé content ---------- */
const CONTACTS = [
  { label: 'chiragtank1971@gmail.com', href: 'mailto:chiragtank1971@gmail.com' },
  { label: '+91 63675 83182', href: 'tel:+916367583182' },
  { label: 'github.com/Chirag-Tank1971', href: 'https://github.com/Chirag-Tank1971', external: true },
  { label: 'linkedin.com/in/chirag-tank', href: 'https://linkedin.com/in/chirag-tank', external: true },
];

const SUMMARY =
  'Full-stack developer (MERN, ASP.NET Core, Python) with hands-on experience evaluating, fine-tuning and deploying OCR and vision-language models on NVIDIA GPU hardware for multilingual document digitisation in Hindi, Urdu and Kaithi. Experienced in building web platforms across HR tech, ed-tech and social media, and in integrating LLM APIs for task classification and routing.';

const SKILLS = [
  ['Languages', 'JavaScript (ES6+), TypeScript, Python, C#'],
  ['Frontend', 'React.js, Angular, Tailwind CSS'],
  ['Backend', 'Node.js, Express.js, ASP.NET Core, FastAPI, REST APIs, WebSockets, JWT Authentication'],
  [
    'AI/ML & LLM',
    'OCR/HTR, Vision-Language Models (Qwen-VL, Gemma, Gemini), PaddleOCR, IndicOCR, Kraken, eScriptorium, Transkribus, Model Fine-Tuning, Model Evaluation & Benchmarking, Local VLM Deployment (NVIDIA DGX Spark), Google Gemini API, OpenRouter',
  ],
  ['Databases', 'MongoDB, SQL Server, Entity Framework Core'],
  ['Testing & API', 'Jest, pytest, Postman, Swagger'],
  ['Cloud & DevOps', 'Docker, GitHub Actions (CI/CD), AWS S3, Vercel, Render, Git'],
];

const EXPERIENCE = [
  {
    role: 'Full Stack Developer',
    org: 'Mintergraph',
    when: 'Sept 2026 – Present',
    where: 'Jaipur, Rajasthan',
    groups: [
      {
        title: 'Document Digitisation (OCR/HTR) for Government Records',
        points: [
          'Evaluated 8+ OCR engines and vision-language models, including PaddleOCR, IndicOCR, GLM-OCR, Qwen3-VL, Gemma and Gemini, for text extraction from thousands of government documents in Hindi, Urdu and Kaithi script.',
          'Designed a two-stage pipeline using IndicOCR for region detection followed by VLM parsing of each region.',
          'Deployed and ran open-weight VLMs locally on an NVIDIA DGX Spark (GB10), comparing them against paid APIs on accuracy, speed and cost.',
          'Fine-tuned handwriting recognition models with Kraken on character, word, sentence and paragraph-level datasets, using eScriptorium and Transkribus for annotation and transcription.',
        ],
      },
      {
        title: 'HR Quarterly Review & Appraisal System',
        points: [
          'Building a MERN-stack appraisal platform with multi-role workflows for admins, managers and employees.',
          'Implemented KRA-based scoring to standardise and automate quarterly performance evaluations across teams.',
        ],
      },
    ],
  },
  {
    role: 'Associate Full Stack Developer (Contract)',
    org: 'Myna Solutions',
    when: 'Oct 2025 – Jan 2026',
    where: 'Hyderabad, India (Remote)',
    groups: [
      {
        points: [
          'Built an AI-powered online tutoring platform end-to-end with React and Node.js, including personalised learning paths and real-time progress tracking for students and tutors.',
          'Delivered live tutoring sessions over WebSockets, with AWS S3 for content storage and RESTful APIs behind a responsive React and Tailwind CSS interface.',
        ],
      },
    ],
  },
  {
    role: '.NET Full Stack Developer Intern',
    org: 'Pratham Software (PSI)',
    when: 'May 2025 – Aug 2025',
    where: 'Jaipur, Rajasthan',
    groups: [
      {
        points: [
          'Developed a social media platform using ASP.NET Core, C#, SQL Server, and Angular, following N-tier architecture.',
          'Designed database schemas and data access layers with Entity Framework Core, improving query performance by ~30%.',
          'Integrated an AI-powered chat feature into the platform using the OpenRouter API.',
        ],
      },
    ],
  },
];

const PROJECTS = [
  {
    role: 'TaskFlow – AI Task Management System',
    stack: 'React.js, Express.js, Node.js, MongoDB, Google Gemini API',
    links: [
      { label: 'Live demo', href: 'https://task-flow-five-snowy.vercel.app' },
      { label: 'GitHub', href: 'https://github.com/Chirag-Tank1971/TaskFlow' },
    ],
    points: [
      'Built a task-processing pipeline with separate classification, routing and CSV/file-processing layers, so new task types can be added without changing the rest of the system.',
      'Implemented a TTL-based caching layer keyed on request parameters and checked before external calls, cutting redundant Gemini API calls by 60–80%.',
      'Added JWT authentication, rate limiting and bulk operations that split large CSV datasets into independently processed batches to avoid timeouts.',
      'Deployed the frontend on Vercel and the Dockerised backend on Render, with a GitHub Actions CI/CD pipeline that builds, tests (Jest) and deploys on every push and pull request.',
    ],
  },
  {
    role: 'Binance Futures Trading Bot',
    stack: 'Python, FastAPI, python-binance',
    points: [
      'Built a FastAPI trading bot on the Binance Futures Testnet with MARKET and LIMIT order execution, structured error handling and logging, tested with pytest.',
    ],
  },
];

const EDUCATION = [
  {
    role: 'Master of Computer Applications (MCA)',
    org: 'Sri Balaji College of Engineering and Technology, Jaipur',
    when: '2024 – 2026',
  },
  {
    role: 'Bachelor of Computer Applications (BCA)',
    org: 'Sri Balaji College of Engineering and Technology, Jaipur',
    when: '2021 – 2024',
  },
];

/* ---------- pieces ---------- */
function Section({ n, title, children }) {
  return (
    <section className="rr-cv-sec">
      <h3 className="rr-cv-label">
        <span className="rr-cv-num">§ {String(n).padStart(2, '0')}</span>
        {title}
      </h3>
      <div className="rr-cv-sec-body">{children}</div>
    </section>
  );
}

function Points({ items }) {
  return (
    <ul className="rr-cv-points">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

export default function ResumeModal({ isOpen, onClose }) {
  const router = useRouter();
  const reduce = useReducedMotion();

  // Close the resume, then take the visitor to the contact form.
  const goToContact = () => {
    onClose();
    if (router.pathname !== '/') {
      router.push('/#contact');
      return;
    }
    // wait for the modal to unmount and the page to be scrollable again
    setTimeout(() => {
      const el = document.getElementById('contact');
      if (!el) return;
      if (window.__lenis) {
        window.__lenis.scrollTo(el);
      } else {
        el.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
      window.history.replaceState(null, '', '#contact');
    }, 350);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    // Only touch scrolling while open, so the preloader's own stop/start of
    // Lenis is never overridden by this effect re-running.
    if (!isOpen) return undefined;
    document.body.style.overflow = 'hidden';
    window.__lenis?.stop();
    roomStore.set({ dialogOpen: true, dotsHover: false });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.__lenis?.start();
      roomStore.set({ dialogOpen: false });
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="rr-cv"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="rr-cv-name"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <motion.div
            className="rr-cv-sheet"
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            initial={reduce ? false : { opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.985 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="rr-cv-bar">
              <p className="rr-cv-bar-label">
                <span className="rr-cv-accent">[ct]</span> Résumé<span className="rr-cv-bar-role"> · Full Stack Developer</span>
              </p>
              <button type="button" className="rr-cv-close" onClick={onClose} aria-label="Close résumé" data-cursor="Close">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <header className="rr-cv-head">
              <h2 id="rr-cv-name" className="rr-cv-name">
                Chirag Tank
              </h2>
              <p className="rr-cv-sub">Rajasthan, India · Open to remote work and relocation</p>
              <ul className="rr-cv-contacts">
                {CONTACTS.map((c) => (
                  <li key={c.href}>
                    <a href={c.href} {...(c.external ? { target: '_blank', rel: 'noreferrer' } : {})}>
                      {c.label}
                    </a>
                  </li>
                ))}
              </ul>
            </header>

            <Section n={1} title="Summary">
              <p className="rr-cv-text">{SUMMARY}</p>
            </Section>

            <Section n={2} title="Skills">
              <dl className="rr-cv-skills">
                {SKILLS.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </Section>

            <Section n={3} title="Experience">
              {EXPERIENCE.map((x) => (
                <article key={x.org} className="rr-cv-item">
                  <div className="rr-cv-item-head">
                    <h4>
                      {x.role} <span className="rr-cv-org">— {x.org}</span>
                    </h4>
                    <span className="rr-cv-when">{x.when}</span>
                  </div>
                  <p className="rr-cv-where">{x.where}</p>
                  {x.groups.map((g, i) => (
                    <div key={g.title || i} className="rr-cv-group">
                      {g.title && <p className="rr-cv-group-title">{g.title}</p>}
                      <Points items={g.points} />
                    </div>
                  ))}
                </article>
              ))}
            </Section>

            <Section n={4} title="Projects">
              {PROJECTS.map((p) => (
                <article key={p.role} className="rr-cv-item">
                  <div className="rr-cv-item-head">
                    <h4>{p.role}</h4>
                  </div>
                  <p className="rr-cv-where">{p.stack}</p>
                  {p.links && (
                    <p className="rr-cv-links">
                      {p.links.map((l) => (
                        <a key={l.href} href={l.href} target="_blank" rel="noreferrer">
                          {l.label} ↗
                        </a>
                      ))}
                    </p>
                  )}
                  <Points items={p.points} />
                </article>
              ))}
            </Section>

            <Section n={5} title="Education">
              {EDUCATION.map((e) => (
                <article key={e.role} className="rr-cv-item">
                  <div className="rr-cv-item-head">
                    <h4>{e.role}</h4>
                    <span className="rr-cv-when">{e.when}</span>
                  </div>
                  <p className="rr-cv-where">{e.org}</p>
                </article>
              ))}
            </Section>

            <footer className="rr-cv-foot">
              <button type="button" onClick={goToContact} className="rr-btn rr-btn-ghost">
                Get in touch
              </button>
              <a href="/assets/Chirag_Tank_Resume.pdf" download="Chirag_Tank_Resume.pdf" className="rr-btn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                Download PDF
              </a>
            </footer>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
