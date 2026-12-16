// IndexNow：文章新增、修改、刪除時主動通知搜尋引擎（Bing、Yandex、Naver、Seznam… 都吃這個；
// Google 不支援，Google 還是靠 sitemap 和 Search Console）。通知一次，所有支援的搜尋引擎都會收到。
//
// 搜尋引擎怎麼確認「這個通知真的是網站主人發的」：去 https://jerrysdiary.com/<KEY>.txt 讀檔案，
// 內容要跟 KEY 一樣。那個檔案放在前端的 client/public/ 底下（換 KEY 要一起換檔名和內容）。
// KEY 本來就是公開的（任何人都能讀那個 .txt），不是密碼，所以直接寫在程式裡。

const KEY = "c26e867e31268b0df5392d8b593809aa";
const SITE_URL = (process.env.SITE_URL || "https://jerrysdiary.com").replace(/\/$/, "");

// 只在正式機（Render 會自動設定 RENDER=true）通知。本機開發時存文章不通知，
// 避免把還沒部署的網址送給搜尋引擎；要在本機測試可以設 INDEXNOW_ENABLED=true
const ENABLED = process.env.INDEXNOW_ENABLED === "true" || process.env.RENDER === "true";

/** 文章的網址，跟前端 lib/seo.ts 的 articlePath 規則一樣 */
function articleUrl(article) {
  return `${SITE_URL}${article.slug ? `/posts/${article.slug}` : `/ArticleDetail/${article._id}`}`;
}

/**
 * 通知搜尋引擎這些網址有變動。不等結果、失敗也不影響存檔（在背景送出，只記 log）
 * @param {string[]} urls 完整網址
 */
function notifyIndexNow(urls) {
  const urlList = [...new Set(urls.filter(Boolean))];
  if (!ENABLED || urlList.length === 0) return;

  fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(SITE_URL).host,
      key: KEY,
      keyLocation: `${SITE_URL}/${KEY}.txt`,
      urlList,
    }),
    signal: AbortSignal.timeout(10000),
  })
    .then((res) => {
      // 200／202 都是成功（202：收到了，還在驗證 key）
      if (res.ok) console.log(`IndexNow 已通知 ${urlList.length} 個網址：`, urlList.join(", "));
      else console.warn(`IndexNow 通知失敗（HTTP ${res.status}）`, urlList.join(", "));
    })
    .catch((err) => console.warn("IndexNow 通知失敗：", err.message));
}

/**
 * 文章存檔或刪除後呼叫。只有「公開過的文章」才需要通知：
 * - 現在是已發布 → 新內容要被收錄
 * - 原本是已發布、現在變草稿或被刪除 → 讓搜尋引擎知道這頁沒了
 * - 網址代稱改了 → 舊網址也通知，搜尋引擎才知道它轉址到新網址
 * 首頁的文章列表也會跟著變，一起通知
 * @param {object|null} before 存檔前的文章（新增時是 null）
 * @param {object|null} after 存檔後的文章（刪除時是 null）
 */
function notifyArticleChange(before, after) {
  const wasPublic = before?.status === "published";
  const isPublic = after?.status === "published";
  if (!wasPublic && !isPublic) return; // 一直都是草稿，搜尋引擎本來就看不到
  notifyIndexNow([
    after && articleUrl(after),
    before && articleUrl(before), // 網址沒變的話會跟上面重複，會被去掉
    `${SITE_URL}/`,
  ]);
}

module.exports = { notifyArticleChange, notifyIndexNow, INDEXNOW_KEY: KEY };
