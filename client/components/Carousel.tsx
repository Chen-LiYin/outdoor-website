import React from "react";
import Image from "next/image";
import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "react-feather";
import Link from "next/link";
import { useMobile } from "../src/MobileContext";
import { Article } from "../lib/api";

interface CarouselProps {
  slides: Article[];
  autoSlide?: boolean;
  autoSlideInterval?: number;
}

export default function Carousel({
  slides,
  autoSlide = false,
  autoSlideInterval = 5000,
}: CarouselProps) {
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
    if (slides.length < 2) return;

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
  }, [autoSlide, slides.length]);

  if (slides.length === 0) return null;

  return (
    <div className="overflow-hidden relative">
      <div
        className={`flex rounded-lg w-full ${isMobileView ? "h-[40vh]" : ""}`}
        style={{
          transition: "opacity 0.5s ease-in-out",
          transform: `translateX(-${currentSlide * 100}%)`,
        }}
      >
        {/* Display Article Content & image */}
        {slides.map((e, index) => (
          <Link
            key={e._id}
            href={`/ArticleDetail/${e._id}`}
            className={`w-full relative flex-shrink-0 flex-grow-0 overflow-hidden rounded-lg`}
          >
            {/* 圖片已經由 Cloudinary 壓縮並自動轉 WebP/AVIF，不需要 Next.js 再處理一次 */}
            <Image
              src={e.image}
              unoptimized
              priority={index === 0}
              className={`rounded-lg ${
                isMobileView ? "h-[400px] " : "lg:h-[700px] md:h-[700px] "
              } w-full object-cover object-center`}
              width={1030}
              height={900}
              alt={e.title}
            />
            <div
              style={{
                background:
                  "linear-gradient(to bottom, rgba(39, 39, 39, 0), rgba(39, 39, 39, 1))",
              }}
              className="absolute w-full bottom-0 left-0 py-6 px-12 flex-col justify-end  text-white"
            >
              <h2 className="text-3xl font-bold pb-2 ">{e.title}</h2>
              <p className="text-lg pb-2">
                {new Date(e.start_date).toLocaleDateString("zh-TW")}
              </p>
              {!isMobileView && (
                <p className="text-lg line-clamp-3">{e.summary}</p>
              )}
            </div>
          </Link>
        ))}
      </div>
      {/* 箭頭這層蓋滿整張圖，設 pointer-events-none 讓點擊穿透到下面的文章連結，只有按鈕本身可以點 */}
      <div className="absolute inset-0 flex items-center justify-between p-4 pointer-events-none">
        <button
          onClick={prev}
          aria-label="上一張"
          className="pointer-events-auto p-1 rounded-full shadow bg-white/50 text-black hover:bg-white"
        >
          <ChevronLeft />
        </button>
        <button
          onClick={next}
          aria-label="下一張"
          className="pointer-events-auto p-1 rounded-full shadow bg-white/50 text-black hover:bg-white"
        >
          <ChevronRight />
        </button>
      </div>
      <div className="absolute bottom-4 right-0 left-0">
        <div className="flex items-center justify-center gap-2">
          {slides.map((e, index) => (
            <div
              key={e._id}
              onClick={() => goToSlide(index)}
              className={`transition-all cursor-pointer w-1.5 h-1.5 bg-white rounded-full ${currentSlide === index ? "p-1 " : "bg-opacity-50 "}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
