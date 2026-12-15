// 一次性：幫現有文章填上網址代稱（slug）。只會更新 slug 這一個欄位，不會動到其他內容，
// 也不會更新 updatedAt（不然 sitemap 的更新時間會全部變成今天）。
// 已經有 slug 的文章會跳過，所以重複執行也沒關係。
//
// 用法（在 server 資料夾）：
//   node scripts/set-article-slugs.js          ← 只列出會改什麼，不寫入
//   node scripts/set-article-slugs.js --apply  ← 真的寫入資料庫
require("dotenv").config();
const mongoose = require("mongoose");
const Article = require("../models/Article");

const SLUGS = {
  "6adf912331dca9da4624bce1": "dolomites-autumn-road-trip",
  "6b1d38894fe2e63b5b189bb5": "estonia-forest-bog-hiking",
  "6a8d811285f4195005b3a296": "qilai-east-ridge-lanshan",
  "6ad224c21ac5e1510f5eeb6b": "italy-driving-tips",
  "6b1c0423a151b7148a71fc69": "mapy-com-offline-hiking-map",
  "6b2041b13a78ed4a1dc6ef46": "wise-vs-revolut",
  "6b203751b8aa274662a447a9": "madrid-airport-to-jaen-by-train",
};

async function main() {
  const apply = process.argv.includes("--apply");
  await mongoose.connect(process.env.MONGO_URI);
  // 先建好「slug 不能重複」的索引，避免同一個 slug 被寫進兩篇
  await Article.syncIndexes();

  for (const [id, slug] of Object.entries(SLUGS)) {
    const article = await Article.findById(id).select("title slug").lean();
    if (!article) {
      console.log(`找不到文章 ${id}，跳過`);
      continue;
    }
    if (article.slug) {
      console.log(`已經有 slug：${article.title} → ${article.slug}，跳過`);
      continue;
    }
    console.log(`${apply ? "寫入" : "（預覽）"} ${article.title} → /posts/${slug}`);
    if (apply) {
      await Article.updateOne({ _id: id }, { $set: { slug } }, { timestamps: false, runValidators: true });
    }
  }
  if (!apply) console.log("\n只是預覽，沒有寫入。確認沒問題後加上 --apply 再執行一次");
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
