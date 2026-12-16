import 'lenis/dist/lenis.css';
import '../styles/globals.css';
import '../styles/room.css';
import '../styles/reactbits.css';
import Head from 'next/head';
import SmoothScroll from '../components/SmoothScroll';
import { useProtect } from '../lib/protect';

export default function App({ Component, pageProps }) {
  // No text selection, copying, right-click, or view-source/DevTools shortcuts.
  useProtect();
  return (
    <>
      {/* Each page sets its own title, description and share tags (SocialMeta). */}
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="robots" content="index, follow, max-image-preview:large" />
        <meta name="author" content="Chirag Tank" />
        <meta name="theme-color" content="#ffffff" />
        {/* Google Search Console ownership check (HTML-tag method). The token is
            public by design: it only proves this site belongs to the Search
            Console account. NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION can override it. */}
        <meta
          name="google-site-verification"
          content={process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || '4ixGZf5Qdq1X0cx7FU1VPvHaLb5UavRDPpSUJgPLAkA'}
        />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=4" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon.png?v=4" />
        <link rel="shortcut icon" href="/favicon.ico?v=4" />
        <link rel="icon" type="image/png" sizes="512x512" href="/assets/Fevicon.png?v=4" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=4" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </Head>
      <SmoothScroll>
        <Component {...pageProps} />
      </SmoothScroll>
    </>
  );
}
