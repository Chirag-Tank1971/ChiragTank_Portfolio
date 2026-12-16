import 'lenis/dist/lenis.css';
import '../styles/globals.css';
import '../styles/room.css';
import '../styles/reactbits.css';
import Head from 'next/head';
import SmoothScroll from '../components/SmoothScroll';

export default function App({ Component, pageProps }) {
  return (
    <>
      {/* Each page sets its own title, description and share tags (SocialMeta). */}
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="robots" content="index, follow, max-image-preview:large" />
        <meta name="author" content="Chirag Tank" />
        <meta name="theme-color" content="#ffffff" />
        {/* Google Search Console ownership check (HTML-tag method): set
            NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION in Vercel to the tag's content value. */}
        {process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION && (
          <meta name="google-site-verification" content={process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION} />
        )}
        <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=3" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon.png?v=3" />
        <link rel="shortcut icon" href="/favicon.ico?v=3" />
        <link rel="icon" type="image/png" sizes="512x512" href="/assets/Fevicon.png?v=3" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </Head>
      <SmoothScroll>
        <Component {...pageProps} />
      </SmoothScroll>
    </>
  );
}
