import Document, { Head, Html, Main, NextScript } from 'next/document';

// 只放全站固定不變的東西；title、description、og 這類每頁不同的 meta 放在 _app.tsx 的 next/head，
// 頁面才能用相同的 key 覆蓋掉預設值（_document 裡的 meta 無法被頁面覆蓋）
class MyDocument extends Document {
  render() {
    return (
      <Html lang="zh-Hant-TW">
        <Head>
          {/* Google Search Console 驗證網站擁有權用的，驗證通過後也要一直留著，刪掉會失去驗證 */}
          <meta
            name="google-site-verification"
            content="hPNyWPs79cn5UlrvVEmEIhdlD7soZ0fLm1vMoVUNOp0"
          />
          <link rel="icon" href="/smalllogo.svg" />
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" />
          <link
            href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@600&display=swap"
            rel="stylesheet"
          ></link>
        </Head>
        <body className=" text-black">
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}

export default MyDocument;
