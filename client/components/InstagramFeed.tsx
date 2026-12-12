import { createElement } from 'react';
import Script from 'next/script';
import { FaInstagram } from 'react-icons/fa';
import PageTitle from './PageTitle';

export const INSTAGRAM_PROFILE = 'https://www.instagram.com/taiwanese_dog/';

// IG 動態牆用第三方工具 Behold（https://behold.so）產生，IG 官方沒有提供整個帳號的嵌入
// Feed ID 放在 client/.env.local 的 NEXT_PUBLIC_BEHOLD_FEED_ID；沒設定時只顯示追蹤按鈕
const FEED_ID = process.env.NEXT_PUBLIC_BEHOLD_FEED_ID;

export default function InstagramFeed() {
  return (
    <section className="px-4">
      <PageTitle zh="Instagram" en="Follow Along" className="mb-8" />
      {FEED_ID && (
        <>
          <Script src="https://w.behold.so/widget.js" type="module" strategy="lazyOnload" />
          {/* behold-widget 是 Behold 的自訂標籤，用 createElement 避免 TypeScript 不認得 */}
          {createElement('behold-widget', { 'feed-id': FEED_ID })}
        </>
      )}
      <div className="flex justify-center mt-6">
        <a
          href={INSTAGRAM_PROFILE}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-gray-900 text-gray-900 hover:bg-gray-900 hover:text-white transition-colors"
        >
          <FaInstagram className="w-5 h-5" />
          追蹤我的 Instagram
        </a>
      </div>
    </section>
  );
}
