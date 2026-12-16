import Document, { Head, Html, Main, NextScript } from 'next/document';

// 只放全站固定不變的東西；title、description、og 這類每頁不同的 meta 放在 _app.tsx 的 next/head，
// 頁面才能用相同的 key 覆蓋掉預設值（_document 裡的 meta 無法被頁面覆蓋）
class MyDocument extends Document {
  render() {
    return (
      <Html lang="zh-Hant-TW">
        <Head>
          {/* Google Search Console 驗證網站擁有權用的，驗證通過後也要一直留著，刪掉會失去驗證。
              第一個是舊網址（jerrys-outdoor-diary.vercel.app）的資源，搬家期間「網址變更」還需要它；
              第二個是新網域 https://jerrysdiary.com/ 的資源 */}
          <meta
            name="google-site-verification"
            content="hPNyWPs79cn5UlrvVEmEIhdlD7soZ0fLm1vMoVUNOp0"
          />
          <meta
            name="google-site-verification"
            content="HC2A1tbTCLMc2FLot836g0N-yMCJifZeGTGs3VwAung"
          />
          <link rel="icon" href="/smalllogo.svg" />
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" />
          <link
            href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@600&display=swap"
            rel="stylesheet"
          ></link>
          {/* 首頁「關於我」最後的手寫標語（只有這裡用手寫字）。&text= 只下載這句用到的字母，檔案很小；
              改了 AboutMe.tsx 的 TAGLINE 文字要一起改這裡 */}
          <link
            href="https://fonts.googleapis.com/css2?family=Caveat:wght@600&display=swap&text=%20%2CDJadefghinorstuv"
            rel="stylesheet"
          ></link>
          {/* 文章內文裡的英文、數字用的襯線字（跟 Noto Serif TC 的英文是同一套設計）。
              Google Fonts 只會下載英文字母那一份，中文還是用系統字，不會變慢 */}
          <link
            href="https://fonts.googleapis.com/css2?family=Source+Serif+4:wght@400;600;700&display=swap"
            rel="stylesheet"
          ></link>
        </Head>
        {/* 字型也設在 body：照片放大、手機目錄側欄、全螢幕地圖這些是直接掛在 body 底下的（createPortal），
            不在 _app 那層 font-noto-serif 的 div 裡面，沒設的話會變成系統字型 */}
        <body className="font-noto-serif text-black">
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}

export default MyDocument;
