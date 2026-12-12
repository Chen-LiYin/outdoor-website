import type { GetServerSideProps } from "next";
import Head from "next/head";
import VedioCard from "../../components/VedioPage/VedioCard";
import { getVideos, Video } from "../../lib/api";
import { cachePublicPage } from "../../lib/pageCache";
import { SITE_NAME } from "../../lib/seo";
import PageTitle from "../../components/PageTitle";

interface VedioPageProps {
  videos: Video[];
  error: string;
}

// 影片清單在後台「頻道管理」維護，這裡在伺服器端抓好再輸出
export const getServerSideProps: GetServerSideProps<VedioPageProps> = async ({ res }) => {
  try {
    const videos = await getVideos();
    cachePublicPage(res);
    return { props: { videos, error: "" } };
  } catch (err) {
    return { props: { videos: [], error: (err as Error).message } };
  }
};

export default function VedioPage({ videos, error }: VedioPageProps) {
  return (
    <div className="max-w-6xl mx-auto px-4 mb-16">
      <Head>
        <title key="title">{`山行頻道｜${SITE_NAME}`}</title>
        <meta key="description" name="description" content="登山健行的影片紀錄" />
        <meta key="og:title" property="og:title" content={`山行頻道｜${SITE_NAME}`} />
        <meta key="og:description" property="og:description" content="登山健行的影片紀錄" />
      </Head>
      <div className="flex justify-center mt-4 mb-8">
        <PageTitle as="h1" zh="山行頻道" en="Trail Films" className="m-2 pb-3 border-b border-gray-900/10 w-full max-w-xs mx-auto" />
      </div>
      {error && <p className="text-center text-red-600">{error}</p>}
      {!error && videos.length === 0 && <p className="text-center text-gray-500">還沒有影片</p>}
      <div className="grid md:grid-cols-2 gap-x-8 gap-y-12 grid-cols-1">
        {videos.map((video) => (
          <VedioCard key={video._id} videoId={video.videoId} title={video.title} />
        ))}
      </div>
    </div>
  );
}
