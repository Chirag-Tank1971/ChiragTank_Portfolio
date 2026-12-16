import Head from 'next/head';
import { SITE_NAME, SITE_URL, abs } from '../lib/site';

/* Everything a search engine or a share card reads about a page: title,
   description, canonical URL, Open Graph and Twitter tags, and optional
   structured data (JSON-LD). Keys let a page override the site defaults. */
export default function SocialMeta({ title, description, image, path = '/', type = 'website', jsonLd }) {
  const url = abs(path);
  const img = abs(image);
  return (
    <Head>
      <title key="title">{title}</title>
      <meta key="description" name="description" content={description} />
      {/* Only an absolute canonical is useful; it is left out in local dev. */}
      {SITE_URL && <link key="canonical" rel="canonical" href={url} />}
      <meta key="og:type" property="og:type" content={type} />
      <meta key="og:site_name" property="og:site_name" content={SITE_NAME} />
      <meta key="og:locale" property="og:locale" content="en_IN" />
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
      {jsonLd && (
        <script
          key="jsonld"
          type="application/ld+json"
          // JSON.stringify output, with "<" escaped so it can't close the script tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
      )}
    </Head>
  );
}
