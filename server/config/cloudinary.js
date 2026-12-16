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

// 影片：檔案很大（手機 30 秒就 30～150MB），不經過我們的後端（Render 免費方案記憶體只有 512MB），
// 改成瀏覽器直接傳到 Cloudinary。後端只負責「簽名」：證明這次上傳是登入的管理者允許的，
// 而且上傳參數（資料夾、轉檔設定）不能被竄改——改了任何一個，Cloudinary 會因為簽名不符而拒絕
// 轉檔改成「背景（非同步）」處理：大一點的影片（實測 60MB 以上）Cloudinary 不肯在上傳的當下同步轉檔，
// 會回「Video is too large to process synchronously」。所以先把原檔存起來，再請它在背景產生兩個檔案：
//   1. 網頁播放用的影片：最長邊 1280px（720p）、自動畫質、H.264 MP4
//      （iPhone 拍的 HEVC .mov 有些瀏覽器播不了，H.264 MP4 所有瀏覽器都能播）
//   2. 封面圖：影片第 0 秒的畫面
// 前端拿到這兩個網址後，會等它們轉好才插進文章
const VIDEO_EAGER = [
  "c_limit,h_1280,q_auto,vc_h264,w_1280/mp4",
  "c_limit,h_1280,q_auto,so_0,w_1280/jpg",
];
const VIDEO_UPLOAD_PARAMS = {
  folder: `${FOLDER}/videos`,
  eager: VIDEO_EAGER.join("|"),
  eager_async: true,
};

function signVideoUpload() {
  const { api_key, api_secret, cloud_name } = cloudinary.config();
  const params = { ...VIDEO_UPLOAD_PARAMS, timestamp: Math.round(Date.now() / 1000) };
  const signature = cloudinary.utils.api_sign_request(params, api_secret);
  return { ...params, signature, api_key, cloud_name };
}

module.exports = { cloudinary, uploadImageBuffer, uploadRawBuffer, signVideoUpload };
