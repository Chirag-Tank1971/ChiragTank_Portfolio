// Case-study content for /projects/[slug]. Order matches PROJECTS in
// lib/content.js; `shape` is the particle object shown in the opening scene.
// Every heading and figure below restates what the write-up already says.
//
// `blueprint` is the architecture diagram: nodes sit on a grid (col, row) and
// edges are [from, to, label, dashed]. `fixes` are problems the write-up
// describes, with what solved them; only facts stated in the write-up.

export const CASES = [
  {
    slug: 'kursi',
    title: 'Kursi',
    subtitle: '3D movie ticket booking platform',
    description:
      'A cinema booking app where you walk the hall in 3D and see the screen from any seat before you book it. Payments are simulated.',
    liveLink: 'https://kursi-find-your-seat.vercel.app/',
    codeLink: 'https://github.com/Chirag-Tank1971/Kursi_FindYourSeat',
    image: '/assets/project_img/kursi.png',
    // Scroll story on the case page (components/room/CaseStory.js).
    story: [
      {
        rail: 'Hall',
        title: 'The hall.',
        text: '500 seats, drawn in 3D with React Three Fiber. Every seat is an instanced mesh, so the whole hall takes only a handful of draw calls.',
      },
      {
        rail: 'Pick',
        title: 'Pick a seat.',
        text: 'Click F-12 and the camera sits you in it, with the film playing on the screen. You see the view before you pay for it.',
      },
      {
        rail: 'Live',
        title: 'Live for everyone.',
        text: 'When someone else takes a seat, it greys out for everyone at once, pushed to every open page over server-sent events.',
      },
      {
        rail: 'Lock',
        title: 'Never sold twice.',
        text: 'Two people reach for the same seat and only one gets it. Held seats stay reserved while you pay, Redis pub/sub keeps every API server in step, and integration tests prove it under heavy concurrency.',
      },
      {
        rail: 'Friends',
        title: 'Bring friends.',
        text: "Share a link and friends see each other's picks as they make them, so the group can choose seats side by side.",
      },
      {
        rail: 'Ticket',
        title: 'Booked.',
        text: "The seats are yours (payments are simulated). The same hall is also a keyboard-navigable ARIA grid, for people who can't use the 3D view.",
      },
    ],
    figures: [
      ['500', 'seats rendered in 3D'],
      ['44 → 81', 'mobile Lighthouse score'],
      ['5,070 → 160 ms', 'main-thread blocking'],
    ],
    sections: [
      {
        heading: 'The hall, in 3D',
        text: 'The booking page renders a 500-seat hall with three.js through React Three Fiber. Click a seat and the camera sits you in it, with the film playing on the screen. Seats are instanced meshes, so the whole hall takes only a handful of draw calls.',
      },
      {
        heading: 'Seats that update live',
        text: "Seats grey out for everyone the moment someone else takes them, using server-sent events, and held seats stay reserved while you pay. A shared link lets friends see each other's picks and choose seats together, with Redis pub/sub passing updates between API servers.",
      },
      {
        heading: 'Accessible, and fast on phones',
        text: 'The seat list is a keyboard-navigable ARIA grid for people who cannot use the 3D view. Replacing the 3D opening curtains with CSS ones on phones took the mobile Lighthouse performance score from 44 to 81 and main-thread blocking time from 5,070 ms to 160 ms.',
      },
      {
        heading: 'Tested on every push',
        text: 'Every push runs unit, Playwright browser, screenshot, accessibility and Lighthouse checks in GitHub Actions. Backend integration tests against Postgres and Redis verify that a seat is never sold twice under heavy concurrency.',
      },
    ],
    tools: ['Next.js', 'TypeScript', 'React Three Fiber', 'Three.js', 'Node.js', 'Express', 'PostgreSQL', 'Redis', 'Server-Sent Events', 'Playwright', 'GitHub Actions', 'Vercel', 'Render'],
    blueprint: {
      nodes: [
        { id: 'web', label: 'Booking app', sub: 'Next.js · React Three Fiber', host: 'Vercel', col: 0, row: 1 },
        { id: 'api', label: 'API servers', sub: 'Node.js · Express', host: 'Render', col: 1, row: 1 },
        { id: 'redis', label: 'Redis', sub: 'pub/sub between API servers', col: 2, row: 0 },
        { id: 'pg', label: 'PostgreSQL', sub: 'seats and bookings', col: 2, row: 2 },
      ],
      edges: [
        ['web', 'api', 'REST · SSE'],
        ['api', 'redis', 'seat updates'],
        ['api', 'pg', 'holds · bookings'],
      ],
      footer: 'GitHub Actions: unit, Playwright, screenshot, accessibility and Lighthouse checks on every push.',
    },
    fixes: [
      {
        problem: 'The 3D opening curtains made phones slow.',
        fix: 'Phones get CSS curtains instead of 3D ones.',
        result: 'Mobile Lighthouse 44 → 81; main-thread blocking 5,070 → 160 ms.',
      },
      {
        problem: 'Two people could reach for the same seat at once.',
        fix: 'Held seats stay reserved while you pay, and Redis pub/sub passes every change between API servers.',
        result: 'Integration tests against Postgres and Redis verify a seat is never sold twice under heavy concurrency.',
      },
      {
        problem: 'A 3D hall shuts out keyboard and screen-reader users.',
        fix: 'The seat list is also a keyboard-navigable ARIA grid.',
      },
    ],
  },
  {
    slug: 'taskflow',
    title: 'TaskFlow',
    subtitle: 'AI task management system',
    description:
      'A task-processing system with separate classification, routing and CSV/file-processing layers, using Google Gemini and a TTL cache that cuts redundant API calls by 60–80%.',
    liveLink: 'https://task-flow-five-snowy.vercel.app',
    codeLink: 'https://github.com/Chirag-Tank1971/TaskFlow',
    image: '/assets/project_img/taskflow.png',
    story: [
      {
        rail: 'Tasks',
        title: 'Tasks come in.',
        text: 'Tasks reach the Express API from the React dashboard. Every request carries a JWT and is rate limited.',
      },
      {
        rail: 'Classify',
        title: 'What kind of task?',
        text: 'The classification layer asks Google Gemini what kind of task each one is.',
      },
      {
        rail: 'Cache',
        title: 'Ask once.',
        text: 'A TTL cache, keyed on the request parameters, is checked before every call. Only a miss goes out to Gemini, which cut redundant calls by 60–80%.',
      },
      {
        rail: 'Route',
        title: 'Where next.',
        text: "The routing layer sends each task where it goes next. Classification, routing and file processing are separate layers, so a new task type doesn't mean touching everything.",
      },
      {
        rail: 'Bulk',
        title: 'Big files, in batches.',
        text: 'A large CSV upload is split into batches that are processed independently, so it no longer runs into timeouts.',
      },
      {
        rail: 'Ship',
        title: 'Shipped on every push.',
        text: 'GitHub Actions builds, tests with Jest and deploys on every push and pull request: the frontend to Vercel, the Dockerised backend to Render.',
      },
    ],
    figures: [
      ['60–80%', 'fewer redundant Gemini calls'],
      ['3', 'pipeline layers'],
    ],
    sections: [
      {
        heading: 'A pipeline in layers',
        text: 'TaskFlow is an AI task management system built around a task-processing pipeline with separate classification, routing and CSV/file-processing layers, so new task types can be added without changing the rest of the system.',
      },
      {
        heading: 'Gemini, behind a cache',
        text: 'It uses the Google Gemini API for classification. A TTL-based caching layer, keyed on request parameters and checked before external calls, cut redundant Gemini API calls by 60–80%.',
      },
      {
        heading: 'Secure bulk work',
        text: 'The backend is secured with JWT authentication and rate limiting, and supports bulk operations that split large CSV datasets into independently processed batches to avoid timeouts.',
      },
      {
        heading: 'Shipped through CI/CD',
        text: 'The frontend is deployed on Vercel and the Dockerised backend on Render, with a GitHub Actions CI/CD pipeline that builds, tests (Jest) and deploys on every push and pull request.',
      },
    ],
    tools: ['React.js', 'Node.js', 'Express.js', 'MongoDB', 'Google Gemini API', 'JWT', 'Docker', 'GitHub Actions (CI/CD)', 'Jest', 'Vercel', 'Render'],
    blueprint: {
      nodes: [
        { id: 'web', label: 'React app', sub: 'task dashboard', host: 'Vercel', col: 0, row: 1 },
        { id: 'api', label: 'Express API', sub: 'JWT · rate limiting', host: 'Docker · Render', col: 1, row: 1 },
        { id: 'db', label: 'MongoDB', sub: 'tasks and users', col: 1, row: 3 },
        { id: 'classify', label: 'Classification', sub: 'what kind of task', col: 2, row: 0 },
        { id: 'route', label: 'Routing', sub: 'where it goes next', col: 2, row: 1 },
        { id: 'csv', label: 'CSV / file processing', sub: 'independent batches', col: 2, row: 2 },
        { id: 'cache', label: 'TTL cache', sub: 'keyed on request parameters', col: 3, row: 0 },
        { id: 'gemini', label: 'Gemini API', sub: 'Google', col: 4, row: 0 },
      ],
      edges: [
        ['web', 'api', 'JWT'],
        ['api', 'classify'],
        ['classify', 'route'],
        ['api', 'csv', 'bulk uploads'],
        ['api', 'db'],
        ['classify', 'cache', 'check first'],
        ['cache', 'gemini', 'on a miss', true],
      ],
      footer: 'GitHub Actions builds, tests (Jest) and deploys on every push and pull request.',
    },
    fixes: [
      {
        problem: 'The same requests kept going out to Gemini.',
        fix: 'A TTL cache keyed on request parameters is checked before every external call.',
        result: '60–80% fewer redundant Gemini API calls.',
      },
      {
        problem: 'Large CSV uploads ran into timeouts.',
        fix: 'Bulk operations split the dataset into batches that are processed independently.',
      },
      {
        problem: 'Adding a task type should not mean touching everything.',
        fix: 'Classification, routing and file processing are separate layers.',
      },
    ],
  },
  {
    slug: 'binance-bot',
    title: 'Futures trading bot',
    subtitle: 'Algorithmic order execution service',
    description:
      'A FastAPI trading bot on the Binance Futures Testnet with MARKET and LIMIT order execution, structured error handling and logging, tested with pytest.',
    liveLink: 'https://frontend-tawny-zeta-56.vercel.app/',
    codeLink: 'https://github.com/Chirag-Tank1971/Tradingbot',
    image: '/assets/project_img/tradingbot.png',
    story: [
      {
        rail: 'Order',
        title: 'An order comes in.',
        text: 'The web client sends an order to a FastAPI service over REST.',
      },
      {
        rail: 'Market',
        title: 'MARKET: fill now.',
        text: 'A MARKET order fills straight away, at the price the market has now.',
      },
      {
        rail: 'Limit',
        title: 'LIMIT: wait for the price.',
        text: 'A LIMIT order waits at the price you set, and fills only when the market reaches it.',
      },
      {
        rail: 'Testnet',
        title: 'No real money.',
        text: 'The service places every order through python-binance on the Binance Futures Testnet, so the bot never learns on real money.',
      },
      {
        rail: 'Logs',
        title: 'Nothing fails quietly.',
        text: 'Structured error handling and logging wrap every order, so a failed order is easy to spot, and pytest covers it.',
      },
    ],
    figures: [
      ['2', 'order types: MARKET and LIMIT'],
      ['Testnet', 'Binance Futures'],
    ],
    sections: [
      {
        heading: 'The service',
        text: 'A trading bot built in Python with FastAPI on the Binance Futures Testnet, using the python-binance library.',
      },
      {
        heading: 'Placing orders safely',
        text: 'It supports MARKET and LIMIT order execution, with structured error handling and logging, and is tested with pytest.',
      },
    ],
    tools: ['Python', 'FastAPI', 'python-binance', 'Binance Futures Testnet', 'pytest', 'REST APIs'],
    blueprint: {
      nodes: [
        { id: 'ui', label: 'Web client', sub: 'web UI', host: 'Vercel', col: 0, row: 0 },
        { id: 'api', label: 'FastAPI service', sub: 'MARKET · LIMIT orders', col: 1, row: 0 },
        { id: 'log', label: 'Errors and logs', sub: 'structured', col: 1, row: 1 },
        { id: 'lib', label: 'python-binance', sub: 'client library', col: 2, row: 0 },
        { id: 'ex', label: 'Binance Futures', sub: 'Testnet', col: 3, row: 0 },
      ],
      edges: [
        ['ui', 'api', 'REST'],
        ['api', 'log'],
        ['api', 'lib'],
        ['lib', 'ex', 'orders'],
      ],
      footer: 'Tested with pytest.',
    },
    fixes: [
      {
        problem: 'A trading bot should not learn on real money.',
        fix: 'Every order goes to the Binance Futures Testnet.',
      },
      {
        problem: 'A failed order is easy to miss.',
        fix: 'Structured error handling and logging around every order, covered by pytest.',
      },
    ],
  },
  {
    slug: 'swiftmart',
    title: 'SwiftMart',
    subtitle: 'Responsive e-commerce storefront',
    description:
      'An e-commerce frontend in React, Redux Toolkit and Tailwind CSS, with product browsing, reactive state management and a smooth shopping cart.',
    liveLink: 'https://ecommerce-website-kr4b.vercel.app/',
    codeLink: 'https://github.com/Chirag-Tank1971/Ecommerce_website.git',
    image: '/assets/project_img/swiftmart.png',
    story: [
      {
        rail: 'Browse',
        title: 'Browse.',
        text: 'Product listings load from a REST API and are built from reusable React components.',
      },
      {
        rail: 'Cart',
        title: 'Add to cart.',
        text: 'Pick a product and it drops into the cart. The count in the header updates at once.',
      },
      {
        rail: 'Store',
        title: 'One store.',
        text: 'The cart and app state live in a Redux Toolkit store, so every part of the page shows the same cart.',
      },
      {
        rail: 'Screens',
        title: 'Every screen.',
        text: 'The layout is built with Tailwind CSS and reflows from three columns on a desktop to one on a phone.',
      },
      {
        rail: 'Sign in',
        title: 'Sign in.',
        text: 'The store has user authentication: shoppers sign in from the header.',
      },
    ],
    figures: [],
    sections: [
      {
        heading: 'The store',
        text: "SwiftMart is an e-commerce website built with React.js for a smooth, responsive shopping experience: dynamic product listings, a shopping cart and user authentication. React's component model keeps the UI made of reusable parts, and state management keeps interactions consistent across the site.",
      },
      {
        heading: 'Built for every screen',
        text: 'The responsive design, built with Tailwind CSS, works on both desktop and mobile. The project focuses on front-end fundamentals: building a scalable, real-world web application.',
      },
    ],
    tools: ['React.js', 'Redux Toolkit', 'Tailwind CSS', 'JavaScript', 'REST APIs', 'Vercel'],
    blueprint: {
      nodes: [
        { id: 'ui', label: 'React components', sub: 'listings · cart · sign-in', host: 'Vercel', col: 0, row: 0 },
        { id: 'store', label: 'Redux Toolkit store', sub: 'cart and app state', col: 1, row: 0 },
        { id: 'api', label: 'REST API', sub: 'product data', col: 2, row: 0 },
      ],
      edges: [
        ['ui', 'store', 'actions'],
        ['store', 'api', 'fetch'],
      ],
      footer: 'Responsive layout with Tailwind CSS.',
    },
    fixes: [],
  },
];
