import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import ResumeModal from '../components/ResumeModal';
import SocialMeta from '../components/SocialMeta';
import { CASES } from '../lib/cases';
import { HOME_TITLE, HOME_DESCRIPTION, PERSON, abs } from '../lib/site';
import { SKILLS, JOURNEY, PROJECTS } from '../lib/content';
import { LABS } from '../lib/lab';
import {
  useDirector,
  usePalette,
  useSectionUrl,
  Preloader,
  TopBar,
  ZoneRail,
  ChapterRail,
  SkillCloud,
  Cursor,
} from '../components/room/chrome';
import { useFeedback } from '../components/room/feedback';
import Noise from '../components/reactbits/Noise';
import { Intro, Approach, About, Skills, Journey, Lab, Work, Contact } from '../components/room/Sections';

// Structured data for search engines: who this is, and the site.
const HOME_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    PERSON,
    {
      '@type': 'WebSite',
      '@id': abs('/#website'),
      url: abs('/'),
      name: 'Chirag Tank',
      description: HOME_DESCRIPTION,
      inLanguage: 'en',
      author: { '@id': PERSON['@id'] },
    },
    {
      '@type': 'ProfilePage',
      '@id': abs('/#page'),
      url: abs('/'),
      name: HOME_TITLE,
      mainEntity: { '@id': PERSON['@id'] },
      hasPart: CASES.map((c) => ({ '@type': 'CreativeWork', name: c.title, url: abs(`/projects/${c.slug}`) })),
    },
  ],
};

// The WebGL stage is client-only and loads after the page shell.
const Stage = dynamic(() => import('../components/room/Stage'), { ssr: false });

const CHAPTER_SETS = {
  journey: { label: 'Journey', items: JOURNEY.map((j) => ({ top: j.rail[0], bottom: j.rail[1] })) },
  lab: {
    label: 'Lab',
    byLab: Object.fromEntries(
      LABS.map((l) => [l.id, l.steps.map((s, i) => ({ top: String(i + 1).padStart(2, '0'), bottom: s.rail }))])
    ),
  },
  work: { label: 'Work', items: PROJECTS.map((p) => ({ top: p.rail[0], bottom: p.rail[1] })) },
};

export default function Home() {
  const [resumeOpen, setResumeOpen] = useState(false);
  const root = useRef(null);
  const openResume = () => setResumeOpen(true);

  useDirector();
  // Mirror the scene tone and its colours onto the page.
  usePalette();
  // Keep the address bar on the current section (/work, /lab, ...).
  useSectionUrl();
  // Press bursts, magnetic buttons, phone taps.
  useFeedback();

  return (
    <>
      <SocialMeta
        title={HOME_TITLE}
        description={HOME_DESCRIPTION}
        image="/og/home.png"
        path="/"
        type="profile"
        jsonLd={HOME_LD}
      />
      <div className="rr" data-tone="red" ref={root}>
        <Preloader />
        <Stage />
        <SkillCloud categories={SKILLS} />
        <TopBar onOpenResume={openResume} />
        <ZoneRail />
        <ChapterRail sets={CHAPTER_SETS} />
        <Cursor />
        {/* Film grain over everything (React Bits "Noise"), very faint. */}
        <Noise fixed opacity={0.035} fps={12} blendMode="multiply" contrast={0.5} zIndex={90} />

        <main>
          <Intro onOpenResume={openResume} />
          <Approach />
          <About />
          <Skills />
          <Journey />
          <Lab />
          <Work />
          <Contact onOpenResume={openResume} />
        </main>
      </div>

      <ResumeModal isOpen={resumeOpen} onClose={() => setResumeOpen(false)} />
    </>
  );
}
