// 把舊的本機上傳（server/uploads/）搬到 Cloudinary，並把文章裡的網址換成 Cloudinary 網址
//   預覽（不會改任何東西）：node scripts/migrate-uploads-to-cloudinary.js
//   正式執行：              node scripts/migrate-uploads-to-cloudinary.js --apply
const fs = require("fs/promises");
const path = require("path");
const mongoose = require("mongoose");
const { compressImage } = require("../utils/image");
require("dotenv").config();
const Article = require("../models/Article");
const { uploadImageBuffer, uploadRawBuffer } = require("../config/cloudinary");

const APPLY = process.argv.includes("--apply");
const UPLOAD_DIR = path.join(__dirname, "..", "uploads");

// 同時抓完整網址（http://localhost:5001/uploads/...）跟相對路徑（/uploads/...）
const UPLOAD_URL_RE = /(?:https?:\/\/[^\s"'()]+?)?\/uploads\/(images|gpx)\/([^\s"'()?#]+)/g;

// 同一個檔案被多篇文章引用時只上傳一次
const uploaded = new Map();

async function toCloudinary(kind, filename) {
  const cacheKey = `${kind}/${filename}`;
  if (!uploaded.has(cacheKey)) {
    let buffer = await fs.readFile(path.join(UPLOAD_DIR, kind, filename));
    // 用原檔名當 public_id 並允許覆蓋：腳本中途失敗重跑時會蓋掉同一個檔案，不會在 Cloudinary 留下重複的圖
    const publicId = `migrated-${path.parse(filename).name}`;

    let url;
    if (kind === "gpx") {
      url = await uploadRawBuffer(buffer, { public_id: `${publicId}.gpx`, overwrite: true });
    } else {
      // 跟網站上傳走同一套壓縮，也順便解決 Cloudinary 免費方案 10MB 的上限
      buffer = await compressImage(buffer, { heic: /\.hei[cf]$/i.test(filename) });
      url = await uploadImageBuffer(buffer, { public_id: publicId, overwrite: true });
    }
    uploaded.set(cacheKey, url);
  }
  return uploaded.get(cacheKey);
}

async function replaceUrls(text) {
  if (!text) return text;
  const matches = [...text.matchAll(UPLOAD_URL_RE)];
  let result = text;
  for (const [full, kind, filename] of matches) {
    const newUrl = APPLY ? await toCloudinary(kind, filename) : `<cloudinary:${kind}/${filename}>`;
    result = result.split(full).join(newUrl);
  }
  return result;
}

async function main() {
  if (APPLY && !process.env.CLOUDINARY_URL) {
    throw new Error("server/.env 還沒設定 CLOUDINARY_URL");
  }
  await mongoose.connect(process.env.MONGO_URI);

  const articles = await Article.find();
  let changedCount = 0;

  for (const article of articles) {
    const changes = {};
    for (const field of ["image", "gpx_file", "content"]) {
      const before = article[field];
      const after = await replaceUrls(before);
      if (after !== before) changes[field] = after;
    }
    if (Object.keys(changes).length === 0) continue;

    changedCount++;
    console.log(`\n[${article.title}] 要更新的欄位：${Object.keys(changes).join("、")}`);
    if (changes.image) console.log(`  image: ${article.image} → ${changes.image}`);
    if (changes.gpx_file) console.log(`  gpx_file: ${article.gpx_file} → ${changes.gpx_file}`);

    // 用 updateOne 直接寫，跳過 schema 驗證跟 updatedAt，避免動到文章的更新時間
    if (APPLY) await Article.updateOne({ _id: article._id }, { $set: changes }, { timestamps: false });
  }

  console.log(
    `\n共 ${articles.length} 篇文章，${changedCount} 篇有本機上傳的檔案，` +
      (APPLY ? `已上傳 ${uploaded.size} 個檔案並更新完成。` : "這是預覽，加上 --apply 才會真的執行。"),
  );
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("搬移失敗：", err.message);
  process.exit(1);
});
