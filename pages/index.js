import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import ResumeModal from '../components/ResumeModal';
import { roomStore } from '../lib/roomStore';
import { SKILLS, JOURNEY, PROJECTS } from '../lib/content';
import { useDirector, Preloader, TopBar, ZoneRail, ChapterRail, SkillCloud, Cursor } from '../components/room/chrome';
import Noise from '../components/reactbits/Noise';
import { Intro, Approach, About, Skills, Journey, Work, Contact } from '../components/room/Sections';

// The WebGL stage is client-only and loads after the page shell.
const Stage = dynamic(() => import('../components/room/Stage'), { ssr: false });

const CHAPTER_SETS = {
  journey: { label: 'Journey', items: JOURNEY.map((j) => ({ top: j.rail[0], bottom: j.rail[1] })) },
  work: { label: 'Work', items: PROJECTS.map((p) => ({ top: p.rail[0], bottom: p.rail[1] })) },
};

export default function Home() {
  const [resumeOpen, setResumeOpen] = useState(false);
  const root = useRef(null);
  const openResume = () => setResumeOpen(true);

  useDirector();

  // Mirror the scene tone onto the page so DOM colours fade with the 3D.
  useEffect(
    () =>
      roomStore.subscribe((s) => {
        if (root.current && root.current.dataset.tone !== s.tone) root.current.dataset.tone = s.tone;
      }),
    []
  );

  return (
    <>
      <div className="rr" data-tone="ink" ref={root}>
        <Preloader />
        <Stage />
        <SkillCloud categories={SKILLS} />
        <TopBar onOpenResume={openResume} />
        <ZoneRail />
        <ChapterRail sets={CHAPTER_SETS} />
        <Cursor />
        {/* Film grain over everything (React Bits "Noise"), very faint. */}
        <Noise fixed opacity={0.07} fps={12} blendMode="overlay" contrast={0.7} zIndex={90} />

        <main>
          <Intro onOpenResume={openResume} />
          <Approach />
          <About />
          <Skills />
          <Journey />
          <Work />
          <Contact onOpenResume={openResume} />
        </main>
      </div>

      <ResumeModal isOpen={resumeOpen} onClose={() => setResumeOpen(false)} />
    </>
  );
}
