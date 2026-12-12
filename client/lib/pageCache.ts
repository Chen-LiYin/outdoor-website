import type { ServerResponse } from 'http';

// 讓 Vercel 的 CDN 把公開頁面暫存起來：
// - 60 秒內同一頁直接給暫存的版本，不用再跟後端拿資料，幾乎瞬間打開
// - 超過 60 秒後（一天以內）的第一個訪客還是先拿到暫存版本，Vercel 同時在背景重抓一份新的，
//   所以後端剛好在睡覺或比較慢的時候，讀者也不用等
// 你在後台發布、修改文章後，最多大約 1 分鐘（再多一次瀏覽）網站就會更新
//
// 只有資料都成功拿到時才呼叫：後端出錯時產生的空白頁面不能被暫存起來
export function cachePublicPage(res: ServerResponse) {
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=86400');
}
