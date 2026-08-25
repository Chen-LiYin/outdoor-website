import Head from 'next/head';
import Footer from '../components/Footer';
import Carousel from '../components/Carousel';
import YoutubeEmbed from '../components/YoutuberEmbed';
import Calender from '../components/Calender';
import { NextPage } from 'next';

const Home: NextPage = () => {
  const youtubeVideoUrl =
    'https://www.youtube.com/embed/GTBu66TTJ7Y?si=TzB3FJo8DxaOObJx&amp;start=1';

  const apiKey = 'AIzaSyCmk2hgPjH4VVamPvWps_LVoufGwcNyF6s';

  const calendarId =
    '046b73c094e301b845bb3c3a9b032dba6874545e9db3aa51fdf78a237fa878c2@group.calendar.google.com';

  return (
    <div className=" font-noto-serif">
      <div className="flex max-w-6xl mx-auto flex-col py-2 min-h-screen">
        <Head>
          <title>Jerry's Diary - 登山戶外旅遊紀錄</title>
        </Head>
        <div className="flex  items-center ">
          <Carousel autoSlide={true} />
        </div>
        <div className=" bg-gray-200 h-[2px] mt-8 rounded-md"></div>
        <div className="   pt-4 flex-col  mt-6">
          <div className="justify-center m-1 items-center">
            <p className="text-center text-xl mb-10">活動總覽</p>
            <Calender apiKey={apiKey} calendarId={calendarId} />
          </div>
        </div>
        <div className=" bg-gray-200 h-[2px] mt-8 rounded-md"></div>
        <div className="   pt-4 flex-col  mt-6">
          <div className="justify-center m-1 items-center">
            <a href="/VedioPage/VedioPage">
              <p className="text-center text-xl mb-10 ">山行頻道</p>
            </a>
            <YoutubeEmbed url={youtubeVideoUrl} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
