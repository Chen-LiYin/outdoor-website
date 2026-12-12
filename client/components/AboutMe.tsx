import { useEffect, useRef, useState } from 'react';
import PageTitle from './PageTitle';

// 首頁的自我介紹，直接改這裡的文字就好
// 第一句會放大當作引言；其他每個字串是一段
const LEAD = '人生就是一場長距離縱走，而我則是不喜歡只走大眾路線的人類。';

const PARAGRAPHS = [
  '比起開發完善的觀光步道，我更迷戀少有人跡的荒野與原始路線，享受背起背包走進山林好幾天、凡事得靠自己判斷路況的自由、在迷霧中尋找方向。',

  '站在這些千年以前曾沈睡在海裡的岩脈上，望著無盡延伸的山脈—總覺得我的靈魂終究是屬於這片曠野，一窺這世界的樣貌。',

  '走得越久，越覺得在野外的每一天都值得被記下來。記錄每趟旅行的過程與沿途光影，希望能幫到正在規劃行程的你，也留給多年後的自己翻閱。',

  '現在的我，暫時把台灣的山林收進行囊，飛到西班牙展開交換生活，把探索野外的半徑延伸到歐洲大陸。從異國如刀鋒般的石灰岩峰，到異鄉街角的日常觀察。',

  '旅途就像山脈一樣沒有終點，我也永遠期待每一次轉彎，又會有什麼驚喜。',
];

// 最後壓軸的手寫標語，分成兩行
// 手寫字型只下載了這兩行用到的字母（_document.tsx 的 Caveat &text=...），改了文字要一起改那邊
const TAGLINE = ['Just go for it,', 'Diving in head first'];

// 大頭照：把照片放到 client/public/about-me.jpg 就會顯示（建議正方形、至少 600×600）
// 也可以換成 Cloudinary 的網址
const PHOTO_SRC = '/about-me.jpg';

// 捲到畫面裡才加上 is-visible，觸發 globals.css 裡 .reveal 的淡入動畫；只觸發一次
function useInView<T extends Element>(threshold = 0.2) {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, visible] as const;
}

export default function AboutMe() {
  const [bodyRef, bodyVisible] = useInView<HTMLDivElement>(0.1);
  const [tagRef, tagVisible] = useInView<HTMLDivElement>(0.4);

  return (
    <section className="max-w-5xl mx-auto px-4">
      <PageTitle zh="關於我" en="About Me" className="mb-12" />

      {/* 手機：照片在上、文字在下；電腦：照片在左（捲動時固定住）、文字在右 */}
      <div
        ref={bodyRef}
        className={`about-reveal flex flex-col md:flex-row items-center md:items-start gap-10 md:gap-16 ${
          bodyVisible ? 'is-visible' : ''
        }`}
      >
        <div className="shrink-0 md:sticky md:top-28 reveal">
          <div className="relative w-52 h-52 md:w-64 md:h-64">
            {/* 錯開的細線圓框，像手繪描邊 */}
            <span
              aria-hidden
              className="absolute inset-0 rounded-full border border-[#ad864c]/60 translate-x-3 translate-y-3"
            />
            <div className="relative w-full h-full rounded-full overflow-hidden bg-[#f3ece1] shadow-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={PHOTO_SRC}
                alt="Jerry 的照片"
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
          </div>
          <p className="mt-6 text-center text-xs tracking-[0.3em] uppercase text-[#ad864c]">
            Taiwan → España
          </p>
        </div>

        <div className="flex-1 min-w-0">
          <p
            className="reveal font-noto-serif text-2xl text-[#3d2a1c] mb-6 text-center md:text-left"
            style={{ '--d': '100ms' } as React.CSSProperties}
          >
            嗨，我是 Jerry。
          </p>

          {/* 第一句放大當引言，左邊一條金色的線 */}
          <blockquote
            className="reveal font-noto-serif text-lg md:text-xl leading-relaxed text-[#3d2a1c] border-l-2 border-[#ad864c] pl-5 mb-8"
            style={{ '--d': '200ms' } as React.CSSProperties}
          >
            {LEAD}
          </blockquote>

          <div className="article-body about-me">
            {PARAGRAPHS.map((text, i) => (
              <p
                key={text}
                className="reveal"
                style={{ '--d': `${300 + i * 120}ms` } as React.CSSProperties}
              >
                {text}
              </p>
            ))}
          </div>
        </div>
      </div>

      {/* 壓軸標語：先畫出一條山稜線，再把文字由左到右展開 */}
      <div
        ref={tagRef}
        className={`about-tagline mt-16 md:mt-24 text-center ${tagVisible ? 'is-visible' : ''}`}
      >
        <svg
          aria-hidden
          viewBox="0 0 300 60"
          className="mx-auto w-56 md:w-72 h-auto text-[#ad864c]"
          fill="none"
        >
          <path
            className="ridge"
            pathLength={1}
            d="M2 56 L48 30 L66 40 L104 10 L134 34 L152 24 L190 50 L214 38 L240 46 L298 56"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
        <p className="tagline-text mt-4 text-[#3d2a1c] leading-[1.05]">
          {TAGLINE.map((line, i) => (
            <span
              key={line}
              className="tagline-line block"
              style={{ '--d': `${900 + i * 700}ms` } as React.CSSProperties}
            >
              {line}
            </span>
          ))}
        </p>
        <p
          className="tagline-sign mt-6 text-sm tracking-[0.3em] text-[#ad864c]"
          style={{ '--d': '2400ms' } as React.CSSProperties}
        >
          — JERRY
        </p>
      </div>
    </section>
  );
}
