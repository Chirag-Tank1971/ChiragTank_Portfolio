// "Document lab" on the home page: a sample land-record page, made up for
// this site (the real records are government data and stay private), and the
// four stages the OCR pipeline takes it through.
//
// Each region is drawn onto the particle page in lib/shapes.js (docShape) at
// the given canvas position, so the detection boxes line up with it exactly.
// Canvas: 600 x 760. `x`/`y` are the text baseline start (or end for `align:
// 'right'`); `size` is the font size in canvas pixels.

export const LAB_FONTS = {
  hi: "'Noto Serif Devanagari', 'Nirmala UI', serif",
  ur: "'Noto Naskh Arabic', 'Segoe UI', serif",
};

export const LAB_REGIONS = [
  { id: 'r1', kind: 'heading', lang: 'hi', text: 'भू-अभिलेख प्रति', x: 60, y: 108, size: 46, weight: 600 },
  { id: 'r2', kind: 'seal', box: [414, 52, 112, 112] },
  { id: 'r3', kind: 'line', lang: 'hi', text: 'ग्राम : रामपुरा', x: 60, y: 222, size: 30 },
  { id: 'r4', kind: 'line', lang: 'hi', text: 'तहसील : सांगानेर', x: 60, y: 282, size: 30 },
  { id: 'r5', kind: 'line', lang: 'hi', text: 'खसरा सं. 214 · रकबा 0.42 हे.', x: 60, y: 342, size: 30 },
  { id: 'r6', kind: 'line', lang: 'hi', text: 'खातेदार : मोहन लाल पुत्र हरि राम', x: 60, y: 402, size: 30 },
  { id: 'r7', kind: 'note', lang: 'ur', text: 'نقل مطابق اصل', x: 540, y: 492, size: 36, align: 'right' },
  { id: 'r8', kind: 'date', lang: 'hi', text: 'दिनांक 12-03-1968', x: 60, y: 582, size: 30 },
  { id: 'r9', kind: 'signature', box: [356, 600, 184, 84] },
];

export const LAB_STEPS = [
  {
    title: 'Scan',
    rail: 'Scan',
    text: 'A page arrives as an image: printed headings, handwriting, a seal, and more than one script on the same sheet.',
  },
  {
    title: 'Find the regions',
    rail: 'Detect',
    text: 'A detection pass (IndicOCR in my pipeline) marks where the text is, line by line, and sets seals and signatures aside.',
  },
  {
    title: 'Read each region',
    rail: 'Read',
    text: 'Each crop goes to a vision-language model, run locally on an NVIDIA DGX Spark, which reads Devanagari and Urdu in context.',
  },
  {
    title: 'Structure the record',
    rail: 'Structure',
    text: 'The readings become fields, so a record can be searched by village, khasra number or name instead of by page.',
  },
];

// What the pipeline hands back at the end, for the sample page above.
export const LAB_RECORD = [
  ['document', 'land_record_copy'],
  ['village', 'रामपुरा'],
  ['tehsil', 'सांगानेर'],
  ['khasra_no', '214'],
  ['area_ha', 0.42],
  ['holder', 'मोहन लाल पुत्र हरि राम'],
  ['note', 'نقل مطابق اصل'],
  ['date', '1968-03-12'],
  ['seal', true],
  ['signed', true],
];

/* --------------------------------------------------------------------------
   The other labs: one run through a project, step by step. Every claim
   restates the project's case write-up (lib/cases.js); names, seats and
   payloads are sample data, and each lab says so on the page.
   Each step: title, rail (chapter-rail label), text, and `out`, the output
   panel: { kv: [[key, value]] } | { log: [[tag, text, meta]] } | { json: [[key, value]] }.
   `prefix` names the particle shapes (Stage GENERATORS), one per step.
   -------------------------------------------------------------------------- */
export const LABS = [
  {
    id: 'ocr',
    tab: 'Document OCR',
    prefix: 'd',
    title: ['From a scan', 'to a searchable record.'],
    panel: 'pipeline output',
    note: 'Sample page made for this site. The real records are government data and stay private.',
    steps: LAB_STEPS,
  },
  {
    id: 'taskflow',
    tab: 'TaskFlow',
    prefix: 't',
    title: ['One task,', 'through the pipeline.'],
    panel: 'request log',
    note: 'A sample run of TaskFlow, recreated for this site. The task and its fields are made up.',
    steps: [
      {
        title: 'A task arrives',
        rail: 'Request',
        text: 'A task comes in through the Express API, which checks the JWT and the rate limit before anything else runs.',
        out: {
          kv: [
            ['request', 'POST /api/tasks'],
            ['task', '"Summarise this week’s support tickets"'],
            ['auth', 'JWT valid'],
            ['rate limit', 'within quota'],
          ],
        },
      },
      {
        title: 'Check the cache',
        rail: 'Cache',
        text: 'Before any call to Gemini, a TTL cache keyed on the request parameters is checked. Repeat requests stop here, which cut redundant Gemini calls by 60–80%.',
        out: {
          log: [
            ['cache', 'key = hash(request parameters)', ''],
            ['cache', 'lookup', 'miss'],
            ['next', 'send to classification', ''],
          ],
        },
      },
      {
        title: 'Classify with Gemini',
        rail: 'Classify',
        text: 'On a miss, the classification layer asks the Google Gemini API what kind of task this is, and the answer is cached until its TTL runs out. The same request again is a cache hit.',
        out: {
          log: [
            ['gemini', 'classify task', 'called'],
            ['gemini', 'type', 'summary'],
            ['cache', 'store answer with TTL', 'saved'],
            ['repeat', 'same request again', 'cache hit · no API call'],
          ],
        },
      },
      {
        title: 'Route it',
        rail: 'Route',
        text: 'The routing layer sends the task on by type. Bulk CSV uploads take their own path: they are split into batches that are processed independently, so large files do not time out.',
        out: {
          json: [
            ['task', 'Summarise this week’s support tickets'],
            ['type', 'summary'],
            ['route', 'summary_queue'],
            ['from_cache', false],
            ['stored_in', 'MongoDB'],
          ],
        },
      },
    ],
  },
  {
    id: 'kursi',
    tab: 'Kursi',
    prefix: 'k',
    title: ['Two people,', 'one seat.'],
    panel: 'event log',
    note: 'A sample run of Kursi, recreated for this site. The viewers and the seat are made up.',
    steps: [
      {
        title: 'Pick a seat',
        rail: 'Pick',
        text: 'Viewer A walks the 500-seat 3D hall and clicks F-12. The camera sits them in it, so they see the screen from that seat before booking.',
        out: {
          kv: [
            ['hall', '500 seats, React Three Fiber'],
            ['viewer A', 'selects F-12'],
            ['viewer B', 'browsing the same show'],
            ['F-12', 'available'],
          ],
        },
      },
      {
        title: 'Hold it',
        rail: 'Hold',
        text: 'The API puts a hold on F-12 for viewer A, stored in PostgreSQL. A held seat stays reserved while they pay.',
        out: {
          log: [
            ['api', 'POST /holds  seat F-12', '201'],
            ['postgres', 'F-12', 'held for viewer A'],
          ],
        },
      },
      {
        title: 'Everyone sees it',
        rail: 'Sync',
        text: 'Redis pub/sub passes the change to every API server, and server-sent events grey F-12 out for everyone else. Viewer B can no longer take it.',
        out: {
          log: [
            ['redis', 'publish seat F-12 held', 'sent'],
            ['sse', 'to viewer B: F-12', 'unavailable'],
            ['viewer B', 'tries F-12', 'refused'],
          ],
        },
      },
      {
        title: 'Book it',
        rail: 'Book',
        text: 'Viewer A pays (payments are simulated) and the hold becomes a booking. Integration tests against Postgres and Redis check that a seat is never sold twice under heavy concurrency.',
        out: {
          json: [
            ['seat', 'F-12'],
            ['status', 'booked'],
            ['viewer', 'A'],
            ['payment', 'simulated'],
            ['sold_twice', false],
          ],
        },
      },
    ],
  },
  {
    id: 'swiftmart',
    tab: 'SwiftMart',
    prefix: 'm',
    title: ['Browse, add,', 'and it all agrees.'],
    panel: 'store log',
    note: 'A sample run of SwiftMart, recreated for this site. The product is made up.',
    steps: [
      {
        title: 'Browse',
        rail: 'Browse',
        text: 'Product listings come from a REST API and render as reusable React components, in a Tailwind CSS layout that works on desktop and mobile.',
        out: {
          kv: [
            ['request', 'GET /products'],
            ['render', 'product cards (React)'],
            ['layout', 'responsive grid, Tailwind CSS'],
          ],
        },
      },
      {
        title: 'Add to cart',
        rail: 'Add',
        text: 'Adding a product dispatches a Redux Toolkit action, and the cart changes in one place: the store.',
        out: {
          log: [
            ['ui', 'click "Add to cart"', ''],
            ['dispatch', 'cart/addItem', 'canvas tote × 1'],
            ['store', 'cart updated', 'ok'],
          ],
        },
      },
      {
        title: 'Same state everywhere',
        rail: 'State',
        text: 'Every part of the page that shows the cart reads the same store, so the header badge and the cart page always agree.',
        out: {
          json: [
            ['cart.items', 1],
            ['cart.lastAdded', 'canvas tote'],
            ['header_badge', 1],
            ['cart_page', 'in sync'],
          ],
        },
      },
    ],
  },
];

export const labById = (id) => LABS.find((l) => l.id === id) || LABS[0];
