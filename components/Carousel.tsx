import React from "react";
import Image from "next/image";
import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "react-feather";
import { useMobile } from "../src/MobileContext";

const slides = [
  {
    title: "高領古道",
    // (限300字)
    date: "2021/10/10",
    summary:
      "北坑溪古道修築於日治大正十二年（1923），完工於大正十四年（1925），全長約74 公里，為日治時期所修築的理蕃道路之一，此道路位於今日新竹五峰鄉與苗栗縣泰安鄉的後山地帶，最大特點是呈現「南北向」的道路系統，在日治時期的山區交通史上扮演著相當重要角色。 從日治大正六年（1917）起，發生霞喀羅事件，造成修築隘勇線，也加速「霞喀羅道路」與「北坑溪道路」的修築，以鎮壓與管理霞喀羅群，但道路沒有直接通過部落。 古道在 2004 年前後，曾由雪霸國家公園整修觀霧到二本松路段，隨即遇到颱風，而荒廢至今。觀霧到檜山駐在所路段，部分變成大鹿林道，從檜山駐在所到田村臺駐在所路段，則屬於崩塌，不利於行",
    content: "Content of Article 1.",
    image: "/photo/001.jpg",
  },
  {
    title: "Article 2 Title",
    date: "2021/09/10",
    summary: "Summary of Article 2.",
    content: "Content of Article 2.",
    image: "/photo/002.jpg",
  },
  {
    title: "Article 3 Title",
    date: "2021/10/10",
    summary: "Summary of Article 3.",
    content: "Content of Article 3.",
    image: "/photo/003.jpg",
  },
  {
    title: "Article 1 Title",
    date: "2021/10/10",
    summary: "Summary of Article 1.",
    content: "Content of Article 1.",
    image: "/photo/004.JPG",
  },
  {
    title: "Article 1 Title",
    date: "2021/10/10",
    summary: "Summary of Article 1.",
    content: "Content of Article 1.",
    image: "/photo/005.jpeg",
  },
];

export default function Carousel({
  autoSlide = false,
  autoSlideInterval = 5000,
}) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const { isMobileView } = useMobile();
  const prev = () => {
    setCurrentSlide((current) =>
      current === 0 ? slides.length - 1 : current - 1
    );
  };

  const next = () => {
    setCurrentSlide((current) =>
      current === slides.length - 1 ? 0 : current + 1
    );
  };

  const goToSlide = (SlideIndex) => {
    setCurrentSlide(SlideIndex);
  };

  // AutoPlay
  useEffect(() => {
    let delayTimer;
    let intervalTimer;

    if (autoSlide) {
      // 延遲 8 秒開始自動播放
      delayTimer = setTimeout(() => {
        intervalTimer = setInterval(next, autoSlideInterval);
      }, 7000);
    }

    return () => {
      clearTimeout(delayTimer);
      clearInterval(intervalTimer);
    };
  }, [autoSlide]);

  return (
    <div className="overflow-hidden relative">
      <div
        className={`flex transition-transform rounded-lg ease-out duration-[0.8s] w-full ${isMobileView ? "h-[50vh]" : "h-[70vh]"}`}
        style={{
          transform: `translateX(-${(currentSlide % slides.length) * 100}%)`,
        }}
      >
        {/* Display Article Content & image */}
        {slides.map((e, index) => (
          <div
            key={index}
            className={`w-full relative flex-shrink-0 flex-grow-0 overflow-hidden rounded-lg`}
          >
            <Image
              src={e.image}
              className={`rounded-lg ${isMobileView ? "h-[560px] w-[800px]" : " "} lg:h-[750px] lg:w-[1600px] md:w-[1400px] md:h-[700px] w-full object-cover object-center`}
              width={1200}
              height={900}
              alt={`Slide ${index}`}
            />
            <div
              style={{
                background:
                  "linear-gradient(to bottom, rgba(39, 39, 39, 0), rgba(39, 39, 39, 0.8))",
              }}
              className="absolute w-full bottom-0 left-0 py-6 px-12 flex-col justify-end  text-white"
            >
              <h2 className="text-3xl font-bold pb-2 ">{e.title}</h2>
              <p className="text-lg pb-2">{e.date}</p>
              {!isMobileView && <p className="text-lg">{e.summary}</p>}
            </div>
          </div>
        ))}
      </div>
      <div className="absolute inset-0 flex items-center justify-between p-4">
        <button
          onClick={prev}
          className="p-1 rounded-full shadow bg-white/50 text-black hover:bg-white"
        >
          <ChevronLeft />
        </button>
        <button
          onClick={next}
          className="p-1 rounded-full shadow bg-white/50 text-black hover:bg-white"
        >
          <ChevronRight />
        </button>
      </div>
      <div className="absolute bottom-4 right-0 left-0">
        <div className="flex items-center justify-center gap-2">
          {slides.map((e, index) => (
            <div
              key={index}
              onClick={() => goToSlide(index)}
              className={`transition-all cursor-pointer w-1.5 h-1.5 bg-white rounded-full ${currentSlide === index ? "p-1 " : "bg-opacity-50 "}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
