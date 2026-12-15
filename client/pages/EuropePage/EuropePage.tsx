import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import DiaryCard from '../../components/DiaryCard';
import { getArticles, getTags, Article, Tag } from '../../lib/api';
import { cachePublicPage } from '../../lib/pageCache';
import { SITE_NAME } from '../../lib/seo';
import PageTitle from '../../components/PageTitle';

interface EuropePageProps {
  articles: Article[];
  error: string;
  tags: Tag[];
}

// 在伺服器端先抓好文章列表，搜尋引擎才看得到每篇文章的標題、摘要和連結
export const getServerSideProps: GetServerSideProps<EuropePageProps> = async ({ res }) => {
  // 標籤、IG 影片抓不到時頁面照常顯示，只是這次不暫存，免得把不完整的頁面存起來
  let complete = true;
  try {
    const [all, tags] = await Promise.all([
      getArticles({ status: 'published', tag: 'europe' }),
      getTags().catch(() => ((complete = false), [] as Tag[])),
    ]);
    if (complete) cachePublicPage(res);
    return { props: { articles: all, error: '', tags } };
  } catch (err) {
    return { props: { articles: [], error: (err as Error).message, tags: [] } };
  }
};

export default function EuropePage({ articles, error }: EuropePageProps) {
  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 mb-16">
      <Head>
        <title key="title">{`歐洲日誌｜${SITE_NAME}`}</title>
        <meta key="description" name="description" content="歐洲旅行與健行紀錄，包含自駕、路線規劃與旅途心得" />
        <meta key="og:title" property="og:title" content={`歐洲日誌｜${SITE_NAME}`} />
        <meta key="og:description" property="og:description" content="歐洲旅行與健行紀錄，包含自駕、路線規劃與旅途心得" />
      </Head>
      <div className="justify-center mt-4 mb-3 items-center">
        <PageTitle as="h1" zh="歐洲日誌" en="Europe Diary" className="m-2 pb-3 border-b border-gray-900/10 w-full max-w-xs mx-auto" />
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
    </div>
  );
}
