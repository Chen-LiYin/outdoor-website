import Head from 'next/head';
import Carousel from '../components/Carousel';
import AboutMe from '../components/AboutMe';
import InstagramFeed from '../components/InstagramFeed';
import type { GetServerSideProps } from 'next';
import { getArticles, getPinnedArticles, Article } from '../lib/api';

interface HomeProps {
  carouselArticles: Article[];
}

const CAROUSEL_COUNT = 5;

// 輪播：有釘選文章就照後台「首頁釘選」的順序顯示；一篇都沒釘選時，自動顯示最新的幾篇
export const getServerSideProps: GetServerSideProps<HomeProps> = async () => {
  const pinned = await getPinnedArticles().catch(() => [] as Article[]);
  if (pinned.length > 0) return { props: { carouselArticles: pinned } };

  const articles = await getArticles({ status: 'published' }).catch(
    () => [] as Article[],
  );
  return { props: { carouselArticles: articles.slice(0, CAROUSEL_COUNT) } };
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
