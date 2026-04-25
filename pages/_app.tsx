import "@/styles/globals.css";
import type { AppProps } from "next/app";
import Head from "next/head";
import { Analytics } from "@vercel/analytics/next";

const siteDescription =
  "WRC Comedy connects fans, comics, and club staff with show listings, etiquette, photos, and silent drink ordering.";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <title>WRC Comedy App</title>
        <meta name="description" content={siteDescription} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="WRC Comedy App" />
        <meta name="twitter:description" content={siteDescription} />
        <meta name="twitter:image" content="/og.png" />
        <meta name="twitter:domain" content="wrccomedy.com" />
        <meta name="twitter:url" content="https://wrccomedy.com" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="WRC Comedy App" />
        <meta property="og:description" content={siteDescription} />
        <meta property="og:image" content="/og.png" />
      </Head>
      <Component {...pageProps} />
      <Analytics />
    </>
  );
}
