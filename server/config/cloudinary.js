const dotenv = require("dotenv");

// 一定要在 require("cloudinary") 之前載入 .env：SDK 在被 require 的當下就會讀 CLOUDINARY_URL
dotenv.config();

const cloudinary = require("cloudinary").v2;

// SDK 會自動讀 .env 的 CLOUDINARY_URL（格式 cloudinary://<api_key>:<api_secret>@<cloud_name>）
cloudinary.config({ secure: true });

const FOLDER = "outdoor-website";

// SDK 預設 60 秒傳不完就放棄（錯誤訊息是 "Request Timeout"）；網路慢時多給一點時間
const UPLOAD_TIMEOUT_MS = 180 * 1000;

// 同時最多傳幾張到 Cloudinary。在編輯器貼上一大段含圖片的內容時，CKEditor 會一次送出所有圖片，
// 全部同時上傳會互相搶頻寬、每張都變慢，很容易超過時間限制；排隊一張張傳反而每張都穩定完成
const MAX_CONCURRENT_UPLOADS = 3;
let activeUploads = 0;
const waitingQueue = [];

async function withUploadSlot(task) {
  if (activeUploads >= MAX_CONCURRENT_UPLOADS) {
    await new Promise((resolve) => waitingQueue.push(resolve));
  }
  activeUploads++;
  try {
    return await task();
  } finally {
    activeUploads--;
    waitingQueue.shift()?.();
  }
}

function uploadStream(buffer, options) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ timeout: UPLOAD_TIMEOUT_MS, ...options }, (err, result) =>
        err ? reject(err) : resolve(result),
      )
      .end(buffer);
  });
}

// 排隊上傳，逾時（http_code 499）就自動重試一次
function upload(buffer, options) {
  return withUploadSlot(async () => {
    try {
      return await uploadStream(buffer, options);
    } catch (err) {
      if (err.http_code !== 499) throw err;
      console.warn("Cloudinary 上傳逾時，重試一次");
      return uploadStream(buffer, options);
    }
  });
}

// 圖片：後端已經用 sharp 壓到最長邊 2000px，這裡直接存
// 回傳的網址加上 f_auto,q_auto：依瀏覽器自動給 WebP/AVIF 並自動調畫質，讀者下載的檔案會小很多
// options 可以帶 public_id 指定檔名（搬移腳本用來讓重跑時覆蓋同一個檔案，不會重複上傳）
async function uploadImageBuffer(buffer, options = {}) {
  const result = await upload(buffer, {
    folder: `${FOLDER}/images`,
    resource_type: "image",
    ...options,
  });
  return cloudinary.url(result.public_id, {
    version: result.version,
    transformation: [{ fetch_format: "auto", quality: "auto" }],
  });
}

// GPX 不是圖片，用 raw 類型原封不動存
async function uploadRawBuffer(buffer, options = {}) {
  const result = await upload(buffer, {
    folder: `${FOLDER}/gpx`,
    resource_type: "raw",
    // raw 檔的 public_id 要自己帶副檔名，網址才會是 .gpx 結尾
    public_id: `${Date.now()}-${Math.round(Math.random() * 1e9)}.gpx`,
    ...options,
  });
  return result.secure_url;
}

module.exports = { cloudinary, uploadImageBuffer, uploadRawBuffer };
