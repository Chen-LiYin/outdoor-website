// pages/_app.js
import "../styles/globals.css";
import Nav from "../components/Nav";
import Header from "../components/Header";
import Footer from "../components/Footer";
import BackToTop from "../components/BackToTop";
import PageDecor, { articleTheme } from "../components/PageDecor";
import { MobileProvider } from "../src/MobileContext";
import { TagsProvider } from "../lib/tags";
import { useRouter } from "next/router";
import Head from "next/head";
import {
  SITE_NAME,
  DEFAULT_TITLE,
  DEFAULT_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
} from "../lib/seo";

export default function MyApp({ Component, pageProps }) {
  const router = useRouter();

  // Define a condition to check if the current route is the dashboard
  const isDashboard = router.pathname.includes("/Dashboard");

  // canonical 去掉 query 跟 hash，避免同一頁因為網址參數不同被當成好幾頁
  const canonicalUrl = absoluteUrl(router.asPath.split(/[?#]/)[0]);

  return (
    <div className=" font-noto-serif">
      {/* 全站預設 meta：每個都有 key，頁面裡用相同 key 的 <Head> 就會覆蓋掉 */}
      <Head>
        <title key="title">{DEFAULT_TITLE}</title>
        <meta key="description" name="description" content={DEFAULT_DESCRIPTION} />
        <link key="canonical" rel="canonical" href={canonicalUrl} />
        <meta key="og:site_name" property="og:site_name" content={SITE_NAME} />
        <meta key="og:type" property="og:type" content="website" />
        <meta key="og:url" property="og:url" content={canonicalUrl} />
        <meta key="og:title" property="og:title" content={DEFAULT_TITLE} />
        <meta key="og:description" property="og:description" content={DEFAULT_DESCRIPTION} />
        <meta key="og:image" property="og:image" content={absoluteUrl(DEFAULT_OG_IMAGE)} />
        <meta key="twitter:card" name="twitter:card" content="summary_large_image" />
        {isDashboard && <meta key="robots" name="robots" content="noindex, nofollow" />}
      </Head>
      <MobileProvider>
        <TagsProvider initialTags={pageProps.tags}>
          <Header mobileHidden={!isDashboard} />
          {/* Conditionally render the Nav component */}
          {!isDashboard && <Nav />}
          {/* isolate：讓角落的裝飾（-z-10）留在內容後面，但不會跑到頁面背景後面去 */}
          <main className="relative isolate">
            {!isDashboard && (
              <PageDecor pathname={router.pathname} theme={articleTheme(pageProps.article?.tags)} />
            )}
            <Component {...pageProps} />
          </main>
          {/* Footer */}
          {!isDashboard && <Footer />}
          {!isDashboard && <BackToTop />}
        </TagsProvider>
      </MobileProvider>
    </div>
  );
}
