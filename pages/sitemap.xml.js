import { CASES } from '../lib/cases';
import { originOf } from '../lib/site';

/* /sitemap.xml: the home page and every case file. The section addresses
   (/about, /work, ...) are the home page again, so they are left out. */

export async function getServerSideProps({ req, res }) {
  const origin = originOf(req);
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: '/', priority: '1.0' },
    ...CASES.map((c) => ({ loc: `/projects/${c.slug}`, priority: '0.8', image: `/og/${c.slug}.png`, title: c.title })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls
  .map(
    (u) => `  <url>
    <loc>${origin}${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${u.priority}</priority>${
      u.image
        ? `
    <image:image><image:loc>${origin}${u.image}</image:loc><image:title>${u.title}</image:title></image:image>`
        : ''
    }
  </url>`
  )
  .join('\n')}
</urlset>
`;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  // Cached at Vercel's edge for a day, so the function rarely runs.
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
  res.end(xml);
  return { props: {} };
}

export default function Sitemap() {
  return null;
}
