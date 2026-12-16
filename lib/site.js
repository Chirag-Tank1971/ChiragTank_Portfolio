import { EMAIL, SOCIALS } from './content';

/* Site-wide facts for search engines and share cards. SITE_URL comes from
   next.config.js: NEXT_PUBLIC_SITE_URL if set, otherwise the Vercel
   production domain (set automatically on every Vercel plan, free included). */
export const SITE_URL = process.env.SITE_URL || '';
export const SITE_NAME = 'Chirag Tank';
export const HOME_TITLE = 'Chirag Tank | Full Stack Developer · MERN, Python, OCR';
export const HOME_DESCRIPTION =
  'Chirag Tank, full-stack developer (MERN, ASP.NET Core, Python). Builds web apps and OCR pipelines that read old Hindi, Urdu and Kaithi records.';

export const abs = (path = '/') => (SITE_URL ? `${SITE_URL}${path}` : path);

// The request's own origin, when no SITE_URL was set at build time.
export const originOf = (req) => {
  if (SITE_URL) return SITE_URL;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  return `${proto}://${req.headers['x-forwarded-host'] || req.headers.host}`;
};

export const PERSON = {
  '@type': 'Person',
  '@id': abs('/#person'),
  name: 'Chirag Tank',
  jobTitle: 'Full Stack Developer',
  url: abs('/'),
  image: abs('/og/home.png'),
  email: `mailto:${EMAIL}`,
  sameAs: SOCIALS.map((s) => s.url),
  knowsAbout: [
    'Full-stack web development',
    'MERN stack',
    'ASP.NET Core',
    'Python',
    'OCR',
    'Vision-language models',
    'LLM API integration',
  ],
};
