import type { GetServerSideProps } from 'next';
import { absoluteUrl } from '../lib/seo';

// 用頁面產生而不是放在 public/，Sitemap 的完整網址才能跟著 NEXT_PUBLIC_SITE_URL 變
export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /Dashboard/',
    'Disallow: /ArticleForm/',
    'Disallow: /Login/',
    '',
    `Sitemap: ${absoluteUrl('/sitemap.xml')}`,
  ].join('\n');

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.write(body);
  res.end();

  return { props: {} };
};

export default function Robots() {
  return null;
}
