// Content for the home page. Facts come from the existing site components.

export const EMAIL = 'chiragtank1971@gmail.com';
export const PHONE = '+91-6367583182';

export const SOCIALS = [
  { name: 'GitHub', url: 'https://github.com/Chirag-Tank1971' },
  { name: 'LinkedIn', url: 'https://linkedin.com/in/chirag-tank' },
  { name: 'X / Twitter', url: 'https://x.com/ChiragT38130967' },
];

export const STATS = [
  { value: '8+', label: 'OCR and vision-language models benchmarked' },
  { value: '3', label: 'scripts digitised: Hindi, Urdu, Kaithi' },
  { value: '60–80%', label: 'fewer redundant Gemini API calls' },
  { value: '~30%', label: 'faster SQL Server queries' },
];

export const SKILLS = [
  { id: 'lang', title: 'Languages', skills: ['JavaScript', 'TypeScript', 'Python', 'C#'] },
  { id: 'front', title: 'Frontend', skills: ['React.js', 'Angular', 'Tailwind CSS', 'Three.js'] },
  {
    id: 'back',
    title: 'Backend & systems',
    skills: ['Node.js', 'Express.js', 'ASP.NET Core', 'FastAPI', 'REST APIs', 'WebSockets', 'JWT'],
  },
  { id: 'data', title: 'Databases & storage', skills: ['MongoDB', 'SQL Server', 'PostgreSQL', 'Redis', 'EF Core'] },
  {
    id: 'ai',
    title: 'AI, OCR & LLMs',
    skills: ['PaddleOCR', 'IndicOCR', 'Kraken', 'Qwen-VL', 'Gemma', 'Gemini API', 'eScriptorium', 'Transkribus', 'OpenRouter'],
  },
  {
    id: 'ops',
    title: 'Cloud, DevOps & testing',
    skills: ['Docker', 'GitHub Actions', 'AWS S3', 'Vercel', 'Render', 'Jest', 'pytest', 'Playwright'],
  },
];

export const SKILL_BLURBS = {
  lang: 'The languages I ship production code in, from React front ends to FastAPI services and ASP.NET Core back ends.',
  front: 'Responsive interfaces in React and Angular, and 3D in the browser with Three.js and React Three Fiber.',
  back: 'APIs and real-time services: REST, WebSockets, server-sent events, JWT auth and rate limiting.',
  data: 'Schema design and query tuning, from MongoDB to SQL Server with Entity Framework Core, plus Postgres and Redis.',
  ai: 'Evaluating, fine-tuning and running OCR and vision-language models for Hindi, Urdu and Kaithi records.',
  ops: 'Dockerised services, CI/CD pipelines in GitHub Actions, and tests at every layer.',
};

export const JOURNEY = [
  {
    year: '2026',
    period: 'Sept 2026 — present',
    role: 'Full Stack Developer',
    org: 'Mintergraph',
    place: 'Jaipur, Rajasthan',
    rail: ['2026', 'Mintergraph'],
    summary: 'Digitising government records written in Hindi, Urdu and Kaithi.',
    points: [
      'Evaluated 8+ OCR engines and vision-language models (PaddleOCR, IndicOCR, GLM-OCR, Qwen3-VL, Gemma, Gemini)',
      'Designed a two-stage pipeline: IndicOCR region detection, then VLM parsing',
      'Ran open-weight VLMs locally on an NVIDIA DGX Spark (GB10) against paid APIs',
      'Fine-tuned Kraken handwriting models with eScriptorium and Transkribus',
      'Building a MERN HR appraisal system with multi-role workflows and KRA scoring',
    ],
  },
  {
    year: '2025',
    period: 'Oct 2025 — Jan 2026',
    role: 'Associate Full Stack Developer (Contract)',
    org: 'Myna Solutions',
    place: 'Hyderabad, remote',
    rail: ['2025–26', 'Myna'],
    summary: 'Built an AI-powered online tutoring platform end to end in React and Node.js.',
    points: [
      'Personalised learning paths and real-time progress tracking',
      'Live tutoring sessions over WebSockets',
      'AWS S3 content storage behind REST APIs',
      'Responsive interface in React and Tailwind CSS',
    ],
  },
  {
    year: '2025',
    period: 'May 2025 — Aug 2025',
    role: '.NET Full Stack Developer Intern',
    org: 'Pratham Software',
    place: 'Jaipur, Rajasthan',
    rail: ['2025', 'PSI'],
    summary: 'A social media platform in ASP.NET Core, C#, SQL Server and Angular, in an N-tier architecture.',
    points: [
      'Designed schemas and data access with Entity Framework Core',
      'Improved query performance by about 30%',
      'Integrated an AI chat feature through the OpenRouter API',
    ],
  },
  {
    year: '2024',
    period: '2024 — 2026',
    role: 'Master of Computer Applications',
    org: 'MCA',
    place: 'Sri Balaji College of Engineering and Technology, Jaipur',
    rail: ['2024–26', 'MCA'],
    summary: 'Cloud architecture, distributed systems, database systems, advanced software engineering and applied AI/ML.',
    points: [],
  },
  {
    year: '2021',
    period: '2021 — 2024',
    role: 'Bachelor of Computer Applications',
    org: 'BCA',
    place: 'Sri Balaji College of Engineering and Technology, Jaipur',
    rail: ['2021–24', 'BCA'],
    summary: 'Data structures, OOP in C++, Java and C#, web development, operating systems, networks and software testing.',
    points: [],
  },
];

export const PROJECTS = [
  {
    id: 'kursi',
    title: 'Kursi',
    kind: '3D movie ticket booking',
    rail: ['01', 'Kursi'],
    description:
      'A cinema booking app where you see the screen from your seat before paying for it. The 500-seat hall is rendered in 3D, seats update live as others book, held seats stay yours while you pay, and friends can pick seats together from a shared link.',
    image: '/assets/project_img/kursi.png',
    liveLink: 'https://kursi-find-your-seat.vercel.app/',
    codeLink: 'https://github.com/Chirag-Tank1971/Kursi_FindYourSeat',
    link: '/projects/kursi',
    tags: ['Next.js', 'TypeScript', 'React Three Fiber', 'Express', 'PostgreSQL', 'Redis', 'Playwright'],
  },
  {
    id: 'taskflow',
    title: 'TaskFlow',
    kind: 'AI task management',
    rail: ['02', 'TaskFlow'],
    description:
      'A task pipeline with separate classification, routing and file-processing layers. A TTL cache cuts redundant Gemini API calls by 60–80%, with JWT auth, rate limiting, and a Dockerised backend shipped through GitHub Actions.',
    image: '/assets/project_img/taskflow.png',
    liveLink: 'https://task-flow-five-snowy.vercel.app',
    codeLink: 'https://github.com/Chirag-Tank1971/TaskFlow',
    link: '/projects/taskflow',
    tags: ['React', 'Node.js', 'MongoDB', 'Google Gemini', 'Docker', 'CI/CD'],
  },
  {
    id: 'binance-bot',
    title: 'Futures trading bot',
    kind: 'Algorithmic execution service',
    rail: ['03', 'Trading bot'],
    description:
      'A FastAPI service on the Binance Futures Testnet that places MARKET and LIMIT orders, with structured error handling and logging, tested with pytest.',
    image: '/assets/project_img/tradingbot.png',
    liveLink: 'https://frontend-tawny-zeta-56.vercel.app/',
    codeLink: 'https://github.com/Chirag-Tank1971/Tradingbot',
    link: '/projects/binance-bot',
    tags: ['Python', 'FastAPI', 'python-binance', 'pytest'],
  },
  {
    id: 'swiftmart',
    title: 'SwiftMart',
    kind: 'E-commerce storefront',
    rail: ['04', 'SwiftMart'],
    description:
      'An online store in React, Redux Toolkit and Tailwind CSS with real-time search, category filters, a reactive cart and a checkout flow.',
    image: '/assets/project_img/swiftmart.png',
    liveLink: 'https://ecommerce-website-kr4b.vercel.app/',
    codeLink: 'https://github.com/Chirag-Tank1971/Ecommerce_website.git',
    link: '/projects/swiftmart',
    tags: ['React.js', 'Redux', 'Tailwind CSS', 'REST APIs'],
  },
];
