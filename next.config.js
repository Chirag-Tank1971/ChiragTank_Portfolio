// Absolute site origin for share (Open Graph) links. Set NEXT_PUBLIC_SITE_URL
// to the public domain; on Vercel the production domain is used if it is unset.
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')
).replace(/\/+$/, '');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Never ship readable source maps to the browser (also the default).
  productionBrowserSourceMaps: false,
  // Don't advertise the framework in response headers.
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  env: {
    SITE_URL,
  },
  // Each home-page section has its own URL (/about, /lab, /work, ...).
  // They all serve the home page; useSectionUrl scrolls to the section.
  async rewrites() {
    return [{ source: '/:section(about|skills|journey|lab|work|contact)', destination: '/' }];
  },
}

module.exports = nextConfig
