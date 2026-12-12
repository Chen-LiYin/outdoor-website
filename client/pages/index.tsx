import Head from 'next/head';
import Carousel from '../components/Carousel';
import AboutMe from '../components/AboutMe';
import InstagramFeed from '../components/InstagramFeed';
import type { GetServerSideProps } from 'next';
import { getArticles, getPinnedArticles, Article } from '../lib/api';
import { cachePublicPage } from '../lib/pageCache';

interface HomeProps {
  carouselArticles: Article[];
}

const CAROUSEL_COUNT = 5;

// 輪播：有釘選文章就照後台「首頁釘選」的順序顯示；一篇都沒釘選時，自動顯示最新的幾篇
export const getServerSideProps: GetServerSideProps<HomeProps> = async ({ res }) => {
  try {
    const pinned = await getPinnedArticles();
    if (pinned.length > 0) {
      cachePublicPage(res);
      return { props: { carouselArticles: pinned } };
    }
    const articles = await getArticles({ status: 'published' });
    cachePublicPage(res);
    return { props: { carouselArticles: articles.slice(0, CAROUSEL_COUNT) } };
  } catch {
    // 後端連不上：先顯示沒有輪播的首頁，而且不暫存，下一個訪客會重新抓
    return { props: { carouselArticles: [] as Article[] } };
  }
};

const Home = ({ carouselArticles }: HomeProps) => {
  return (
    <div className=" font-noto-serif">
      <div className="flex max-w-6xl mx-auto flex-col py-2 min-h-screen">
        <Head>
          <title>Jerry's Diary - 登山戶外旅遊紀錄</title>
        </Head>
        <div className="flex  items-center ">
          <Carousel slides={carouselArticles} autoSlide={true} />
        </div>
        <div className="bg-gray-200 h-[2px] mt-8 rounded-md"></div>
        <div className="mt-12">
          <AboutMe />
        </div>
        <div className="bg-gray-200 h-[2px] mt-12 rounded-md"></div>
        <div className="mt-12 mb-12">
          <InstagramFeed />
        </div>
      </div>
    </div>
  );
};

export default Home;
