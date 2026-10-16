const dotenv = require("dotenv");

// 一定要在 require("cloudinary") 之前載入 .env：SDK 在被 require 的當下就會讀 CLOUDINARY_URL
dotenv.config();

const cloudinary = require("cloudinary").v2;

// SDK 會自動讀 .env 的 CLOUDINARY_URL（格式 cloudinary://<api_key>:<api_secret>@<cloud_name>）
cloudinary.config({ secure: true });

const FOLDER = "outdoor-website";

// 圖片：存進 Cloudinary 時先把超大的手機原圖縮到最長邊 2000px，省空間
// 回傳的網址再加上 f_auto,q_auto：依瀏覽器自動給 WebP/AVIF 並自動調畫質，讀者下載的檔案會小很多
// options 可以帶 public_id 指定檔名（搬移腳本用來讓重跑時覆蓋同一個檔案，不會重複上傳）
function uploadImageBuffer(buffer, options = {}) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: `${FOLDER}/images`,
          resource_type: "image",
          transformation: [{ width: 2000, height: 2000, crop: "limit" }],
          ...options,
        },
        (err, result) => {
          if (err) return reject(err);
          resolve(
            cloudinary.url(result.public_id, {
              version: result.version,
              transformation: [{ fetch_format: "auto", quality: "auto" }],
            }),
          );
        },
      )
      .end(buffer);
  });
}

// GPX 不是圖片，用 raw 類型原封不動存
function uploadRawBuffer(buffer, options = {}) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: `${FOLDER}/gpx`,
          resource_type: "raw",
          // raw 檔的 public_id 要自己帶副檔名，網址才會是 .gpx 結尾
          public_id: `${Date.now()}-${Math.round(Math.random() * 1e9)}.gpx`,
          ...options,
        },
        (err, result) => (err ? reject(err) : resolve(result.secure_url)),
      )
      .end(buffer);
  });
}

module.exports = { cloudinary, uploadImageBuffer, uploadRawBuffer };
