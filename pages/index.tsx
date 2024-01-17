import Head from "next/head";
import Footer from "../components/Footer";
import Carousel from "../components/Carousel";
import { NextPage } from "next";

const Home: NextPage = () => {
  return (
    <div className=" font-noto-serif">
      <div className="flex max-w-6xl mx-auto flex-col py-2 min-h-screen">
        <Head>
          <title>豬窩戶外工作室</title>
        </Head>
        <div className="flex  items-center ">
          <Carousel autoSlide={true} />
        </div>
      </div>
      {/* Footer */}
      <Footer />
    </div>
  );
};

export default Home;
