import { originOf } from '../lib/site';

/* /robots.txt: the production site is open to crawlers and points them at
   the sitemap. Vercel preview deployments ask not to be indexed, so test
   builds never compete with the real site in search results. */
export async function getServerSideProps({ req, res }) {
  const production = !process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production';
  const body = production
    ? `User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${originOf(req)}/sitemap.xml
`
    : `User-agent: *
Disallow: /
`;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
  res.end(body);
  return { props: {} };
}

export default function Robots() {
  return null;
}
