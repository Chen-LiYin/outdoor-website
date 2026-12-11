import type { Reel } from "../lib/api";

export const reelUrl = (reel: Pick<Reel, "kind" | "shortcode">) =>
  `https://www.instagram.com/${reel.kind}/${reel.shortcode}/`;

// IG 官方嵌入一定會帶上方的帳號列、下方的按讚留言列，也沒有設定可以關掉。
// 這裡的做法是「裁切」：外框做成 9:16 的直式影片大小，把 iframe 放大、往上移，
// 只露出中間的影片，帳號列、按讚列和左右的黑邊都被外框切掉。
//
// IG 嵌入裡，影片區是 4:5 的框，直式影片置中、左右是黑邊；
// 外框寬度 C 時，iframe 要放大到 C × (16/9) ÷ (5/4) ≈ 1.4222 倍，影片才剛好填滿外框。
const IFRAME_WIDTH_RATIO = 16 / 9 / (5 / 4);
// 上方帳號列的高度（px）。如果 IG 改版後上面露出一條白邊或影片被切掉，調這個數字
const HEADER_HEIGHT = 54;
// 下方按讚、留言列大概的高度，只是讓 iframe 夠高，會被外框切掉
const FOOTER_HEIGHT = 260;

function ReelVideo({ reel }: { reel: Reel }) {
  return (
    <figure className="w-full max-w-[300px] mx-auto">
      <div className="relative w-full aspect-[9/16] overflow-hidden rounded-xl bg-black shadow-md">
        <iframe
          src={`${reelUrl(reel)}embed/`}
          title="Instagram 影片"
          loading="lazy"
          scrolling="no"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          className="absolute border-0"
          style={{
            width: `${IFRAME_WIDTH_RATIO * 100}%`,
            left: `${((1 - IFRAME_WIDTH_RATIO) / 2) * 100}%`,
            top: -HEADER_HEIGHT,
            height: `calc(100% + ${HEADER_HEIGHT + FOOTER_HEIGHT}px)`,
          }}
        />
      </div>
      {/* 跟文章圖片的註解同一種樣式：灰色小字、置中、前面有 ▲ */}
      {reel.caption && (
        <figcaption className="mt-3 text-sm leading-relaxed text-gray-500 text-center">
          ▲ {reel.caption}
        </figcaption>
      )}
    </figure>
  );
}

export default function InstagramReels({ reels }: { reels: Reel[] }) {
  if (reels.length === 0) return null;

  return (
    <div className="grid gap-x-8 gap-y-10 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 items-start">
      {reels.map((reel) => (
        <ReelVideo key={reel._id} reel={reel} />
      ))}
    </div>
  );
}
