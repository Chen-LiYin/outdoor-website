import type { GetServerSideProps } from 'next';
import { getArticles } from '../lib/api';
import { absoluteUrl, articlePath } from '../lib/seo';

const STATIC_PATHS = [
  '/',
  '/RecordPage/RecordPage',
  '/DiaryPage/DiaryPage',
  '/MapPage/MapPage',
  '/VedioPage/VedioPage',
  '/EuropePage/EuropePage',
  '/DivingPage/DivingPage',
  '/QAPage/QAPage',
];

function urlEntry(path: string, lastmod?: string): string {
  return `  <url>\n    <loc>${absoluteUrl(path)}</loc>${
    lastmod ? `\n    <lastmod>${new Date(lastmod).toISOString()}</lastmod>` : ''
  }\n  </url>`;
}

// 每次請求 /sitemap.xml 時即時從後端抓已發布的文章，新文章不用手動更新 sitemap
export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  // 後端（Render 免費方案）休眠中抓不到文章時，照樣回傳分類頁，但不要快取，
  // 不然「沒有文章的 sitemap」會被 CDN 存一個小時
  let ok = true;
  const articles = await getArticles({ status: 'published' }).catch(() => ((ok = false), []));

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...STATIC_PATHS.map((path) => urlEntry(path)),
    ...articles.map((a) => urlEntry(articlePath(a), a.updatedAt)),
    '</urlset>',
  ].join('\n');

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader(
    'Cache-Control',
    ok ? 'public, s-maxage=3600, stale-while-revalidate' : 'no-store',
  );
  res.write(xml);
  res.end();

  return { props: {} };
};

export default function Sitemap() {
  return null;
}
