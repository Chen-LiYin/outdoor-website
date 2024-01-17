import React from "react";
import Image from "next/image";
import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "react-feather";
import { useMobile } from "../src/MobileContext";

const slides = [
  "/photo/001.jpg",
  "/photo/002.jpg",
  "/photo/003.jpg",
  "/photo/004.JPG",
  "/photo/005.jpeg",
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
    setCurrentSlide((current) => (current + 1) % slides.length);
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
        className={`flex transition-transform ease-out duration-[0.8s] w-full ${isMobileView ? "h-[40vh]" : "h-[70vh]"}`}
        style={{ transform: `translateX(-${currentSlide * 100}%)` }}
      >
        {slides.map((e, index) => (
          <Image
            key={index}
            className={`rounded-lg ${isMobileView ? "h-[480px] w-[800px]" : "h-[750px] w-[1600px]"} object-cover  object-center`}
            src={e}
            width={1200}
            height={900}
            alt={`Slide ${index}`}
          />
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
              className={`transition-all w-1.5 h-1.5 bg-white rounded-full ${currentSlide === index ? "p-0.5" : "bg-opacity-50 "}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
