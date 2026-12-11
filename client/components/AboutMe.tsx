// 首頁的自我介紹，直接改這裡的文字就好
// 每個字串是一段，段落之間會自動空一行
const PARAGRAPHS = [
  '如果把人生比作一場長距離縱走，我大概就是那種不喜歡只走大眾路線的旅人。',

  '平日隱身在都市節奏裡，一有機會就忍不住往野外跑。比起開發完善的觀光步道，我更迷戀少有人跡的荒野與原始路線，享受背起背包走進山林好幾天、凡事得靠自己判斷路況的自由——在營地頂著冷風等日出、在迷霧中尋找方向，直到翻過鞍部、整片山谷在眼前攤開。站在這些千年以前曾沈睡在海裡的岩脈上，望著無盡延伸的山脈，我總忍不住想：看來我的靈魂終究是屬於這片曠野，如今被身為旅人的我們，一窺這世界的樣貌。',

  "走得越久，越覺得在野外的每一天都值得被記下來。於是我開始寫 Jerry's Diary，記錄每趟荒野行走的過程、GPX 航跡與沿途光影，希望能幫到正在規劃行程的你，也留給多年後的自己翻閱。",

  '現在的我，暫時把台灣的山林收進行囊，飛到西班牙展開交換生活，把探索野外的半徑延伸到歐洲大陸。從異國如刀鋒般的石灰岩峰，到異鄉街角的日常觀察，都分別收錄在「歐洲日誌」與「日常隨筆」裡。對我來說，這趟旅途就像山脈一樣沒有終點，我也永遠期待每一次轉彎，又會有什麼驚喜。',
];

// 大頭照：把照片放到 client/public/about-me.jpg 就會顯示（建議正方形、至少 600×600）
// 也可以換成 Cloudinary 的網址
const PHOTO_SRC = '/about-me.jpg';

export default function AboutMe() {
  return (
    <section className="max-w-5xl mx-auto px-4">
      <h2 className="text-center text-xl mb-10">關於我</h2>
      {/* 手機：照片在上、文字在下；電腦：照片在左、文字在右 */}
      <div className="flex flex-col md:flex-row items-center md:items-start gap-8 md:gap-12">
        <div className="shrink-0 w-48 h-48 md:w-64 md:h-64 rounded-full overflow-hidden bg-gray-100 ring-4 ring-[#ad864c]/30 shadow-md">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={PHOTO_SRC}
            alt="Jerry 的照片"
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-lg font-semibold text-gray-900 mb-4 text-center md:text-left">
            嗨，我是 Jerry。
          </p>
          <div className="article-body about-me">
            {PARAGRAPHS.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
