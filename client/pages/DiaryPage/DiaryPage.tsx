import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import DiaryCard from '../../components/DiaryCard';
import InstagramReels from '../../components/InstagramReels';
import { getArticles, getTags, getReels, Article, Tag, Reel } from '../../lib/api';
import { cachePublicPage } from '../../lib/pageCache';
import { SITE_NAME } from '../../lib/seo';
import PageTitle from '../../components/PageTitle';

interface DiaryPageProps {
  articles: Article[];
  error: string;
  tags: Tag[];
  reels: Reel[];
}

// 在伺服器端先抓好文章列表，搜尋引擎才看得到每篇文章的標題、摘要和連結
export const getServerSideProps: GetServerSideProps<DiaryPageProps> = async ({ res }) => {
  // 標籤、IG 影片抓不到時頁面照常顯示，只是這次不暫存，免得把不完整的頁面存起來
  let complete = true;
  try {
    const [all, tags, reels] = await Promise.all([
      getArticles({ status: 'published', tag: 'diary' }),
      getTags().catch(() => ((complete = false), [] as Tag[])),
      getReels().catch(() => ((complete = false), [] as Reel[])),
    ]);
    if (complete) cachePublicPage(res);
    return { props: { articles: all, error: '', tags, reels } };
  } catch (err) {
    return { props: { articles: [], error: (err as Error).message, tags: [], reels: [] } };
  }
};

export default function DiaryPage({ articles, error, reels }: DiaryPageProps) {
  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 mb-16">
      <Head>
        <title key="title">{`日常隨筆｜${SITE_NAME}`}</title>
        <meta key="description" name="description" content="山行之外的日常生活隨筆與心情記錄" />
        <meta key="og:title" property="og:title" content={`日常隨筆｜${SITE_NAME}`} />
        <meta key="og:description" property="og:description" content="山行之外的日常生活隨筆與心情記錄" />
      </Head>
      <div className="flex justify-center mt-4 mb-3 items-center">
        <PageTitle as="h1" zh="日常隨筆" en="Daily Notes" className="m-2 pb-3 border-b border-gray-900/10 w-full max-w-xs mx-auto" />
      </div>
      {error && <p className="text-center text-red-600">{error}</p>}
      {!error && articles.length === 0 && (
        <p className="text-center text-gray-500">還沒有文章</p>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-8 md:gap-x-6 md:gap-y-10">
        {articles.map((article) => (
          <DiaryCard
            key={article._id}
            id={article._id}
            slug={article.slug}
            title={article.title}
            summary={article.summary}
            image={article.image}
            tags={article.tags}
            date={new Date(article.start_date).toLocaleDateString('zh-TW')}
          />
        ))}
      </div>
      {reels.length > 0 && (
        <section className="mt-16 mb-12">
          <PageTitle zh="生活片段" en="Little Moments" className="mb-8" />
          <div className="max-w-5xl mx-auto">
            <InstagramReels reels={reels} />
          </div>
        </section>
      )}
    </div>
  );
}
