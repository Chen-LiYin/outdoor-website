import React from "react";
import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "react-feather";
import Link from "next/link";
import { Article } from "../lib/api";
import { articlePath } from "../lib/seo";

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
  // position 是軌道目前停在第幾張；軌道最後面多複製一張第一張，
  // 從最後一張按「下一張」時會繼續往左滑到這張複製的，滑完再瞬間跳回真正的第一張，
  // 看起來就是無限往同一個方向輪播，不會整排倒退滑回第一張
  const [position, setPosition] = useState(0);
  const [animate, setAnimate] = useState(true);
  const count = slides.length;
  const currentSlide = count ? position % count : 0;

  // 手機滑動：手指拖曳時照片跟著手指移動（dragX 是目前拖了幾 px），放開後依距離決定換頁或彈回
  const [dragX, setDragX] = useState(0);
  const touch = useRef<{
    x: number;
    y: number;
    time: number;
    axis: "x" | "y" | null; // 先判斷使用者是要左右滑輪播，還是上下捲頁面
  } | null>(null);
  const draggingRef = useRef(false);
  const justSwipedRef = useRef(false);

  const next = () => {
    if (draggingRef.current) return; // 自動播放不要在手指拖曳時突然換頁
    setAnimate(true);
    setPosition((p) => Math.min(p + 1, count));
  };

  const prev = () => {
    if (position > 0) {
      setAnimate(true);
      setPosition(position - 1);
      return;
    }
    // 在第一張按「上一張」：先瞬間跳到最後面那張複製的第一張，等畫面更新後再往右滑到最後一張
    setAnimate(false);
    setPosition(count);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setAnimate(true);
        setPosition(count - 1);
      }),
    );
  };

  const goToSlide = (index: number) => {
    setAnimate(true);
    setPosition(index);
  };

  // 滑到複製的第一張之後，關掉動畫瞬間跳回真正的第一張
  const handleTransitionEnd = (e: React.TransitionEvent) => {
    if (e.target !== e.currentTarget) return; // 只處理軌道本身的滑動，不管裡面其他元素的動畫
    if (position === count) {
      setAnimate(false);
      setPosition(0);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (count < 2) return;
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY, time: Date.now(), axis: null };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const start = touch.current;
    if (!start) return;
    const t = e.touches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (!start.axis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; // 移動太少，還看不出方向
      start.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (start.axis === "x") {
        draggingRef.current = true;
        setAnimate(false);
      }
    }
    if (start.axis !== "x") return; // 上下滑就交給瀏覽器捲動頁面
    // 第一張再往右拖（前面沒有照片了）加一點阻力
    setDragX(position === 0 && dx > 0 ? dx * 0.35 : dx);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start || start.axis !== "x") return;
    const width = e.currentTarget.getBoundingClientRect().width;
    const dx = e.changedTouches[0].clientX - start.x;
    const speed = Math.abs(dx) / Math.max(1, Date.now() - start.time); // px/ms
    // 拖超過 1/5 寬，或快速撥一下，就換頁
    const passed = Math.abs(dx) > width / 5 || (speed > 0.4 && Math.abs(dx) > 30);
    draggingRef.current = false;
    justSwipedRef.current = true; // 剛滑完不要觸發點擊進入文章
    setTimeout(() => (justSwipedRef.current = false), 350);
    setDragX(0);
    if (!passed) {
      setAnimate(true); // 距離不夠，彈回原本那張
      return;
    }
    if (dx < 0) {
      next();
    } else if (position > 0) {
      setAnimate(true);
      setPosition(position - 1);
    } else {
      // 第一張往右滑：先瞬間跳到最後面複製的第一張（帶著目前拖曳的位置），再滑到最後一張
      prev();
    }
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
    <div
      className="overflow-hidden relative"
      // 只讓瀏覽器處理上下捲動，左右滑動交給輪播
      style={{ touchAction: "pan-y" }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      // 滑動結束時手指放開的位置剛好在照片上，會被當成「點擊」進入文章，這裡擋掉
      onClickCapture={(e) => {
        if (justSwipedRef.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      <div
        className="flex rounded-lg w-full"
        style={{
          transition: animate ? "transform 0.7s cubic-bezier(0.65, 0, 0.35, 1)" : "none",
          transform: `translateX(calc(-${position * 100}% + ${dragX}px))`,
        }}
        onTransitionEnd={handleTransitionEnd}
      >
        {/* Display Article Content & image */}
        {[...slides, ...(count > 1 ? [slides[0]] : [])].map((e, index) => (
          <Link
            key={index === count ? `${e._id}-clone` : e._id}
            // 複製的那張只是動畫用，不要讓鍵盤或螢幕閱讀器讀到兩次
            aria-hidden={index === count || undefined}
            tabIndex={index === count ? -1 : undefined}
            href={articlePath(e)}
            className={`w-full relative flex-shrink-0 flex-grow-0 overflow-hidden rounded-lg`}
          >
            {/* 圖片已經由 Cloudinary 壓縮並自動轉 WebP/AVIF，不需要 Next.js 再處理一次 */}
            <Image
              src={e.image}
              unoptimized
              priority={index === 0}
              // 手機：照片照 4:3 的比例顯示，螢幕越寬照片越高，不會因為固定高度被切成扁長條；
              // 對焦點放在畫面偏下（65%），人物通常在照片下半部，裁切時才不會把人切掉
              // 電腦：維持 700px 高、置中裁切
              className="rounded-lg w-full aspect-[4/3] h-auto object-cover object-[50%_65%] md:aspect-auto md:h-[700px] md:object-center"
              width={1030}
              height={900}
              alt={e.title}
            />
            <div
              style={{
                background:
                  "linear-gradient(to bottom, rgba(39, 39, 39, 0), rgba(39, 39, 39, 1))",
              }}
              className="absolute w-full bottom-0 left-0 pt-6 pb-10 md:pb-12 px-6 md:px-12 flex-col justify-end  text-white"
            >
              {/* 手機的標題縮小、最多兩行，才不會蓋住大半張照片 */}
              <h2 className="text-xl md:text-3xl font-bold pb-1 md:pb-2 leading-snug line-clamp-2">{e.title}</h2>
              <p className="text-sm md:text-lg pb-2 opacity-90">
                {new Date(e.start_date).toLocaleDateString("zh-TW")}
              </p>
              {/* 摘要只在電腦版顯示；用 CSS 判斷，手機剛打開時才不會先閃出摘要再消失 */}
              <div className="hidden md:block">
                <p className="text-lg line-clamp-3">{e.summary}</p>
              </div>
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
            <button
              type="button"
              aria-label={`第 ${index + 1} 張`}
              key={e._id}
              onClick={() => goToSlide(index)}
              // 全站的 button 預設有 padding，這裡要用 p-0 清掉，不然小圓點會被撐成長條
              className={`p-0 h-2 rounded-full bg-white transition-all cursor-pointer ${currentSlide === index ? "w-5" : "w-2 bg-opacity-50"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
