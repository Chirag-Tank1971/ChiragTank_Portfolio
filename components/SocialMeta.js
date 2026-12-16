import Head from 'next/head';

const SITE_URL = process.env.SITE_URL || '';

/* Open Graph and Twitter card tags. Keys let a page override the site defaults. */
export default function SocialMeta({ title, description, image, path = '/' }) {
  const url = `${SITE_URL}${path}`;
  const img = `${SITE_URL}${image}`;
  return (
    <Head>
      <meta key="og:type" property="og:type" content="website" />
      <meta key="og:site_name" property="og:site_name" content="Chirag Tank" />
      <meta key="og:title" property="og:title" content={title} />
      <meta key="og:description" property="og:description" content={description} />
      <meta key="og:url" property="og:url" content={url} />
      <meta key="og:image" property="og:image" content={img} />
      <meta key="og:image:width" property="og:image:width" content="1200" />
      <meta key="og:image:height" property="og:image:height" content="630" />
      <meta key="og:image:alt" property="og:image:alt" content={title} />
      <meta key="twitter:card" name="twitter:card" content="summary_large_image" />
      <meta key="twitter:title" name="twitter:title" content={title} />
      <meta key="twitter:description" name="twitter:description" content={description} />
      <meta key="twitter:image" name="twitter:image" content={img} />
    </Head>
  );
}
