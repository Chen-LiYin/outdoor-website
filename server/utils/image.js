const sharp = require("sharp");
const heicConvert = require("heic-convert");

// 最長邊 2000px：網頁上看起來夠清楚，約 4MP，遠低於 Cloudinary 免費方案 10MB / 25MP 的上限
const MAX_DIMENSION = 2000;

function isHeic(file) {
  return /\.hei[cf]$/i.test(file.originalname) || /heic|heif/i.test(file.mimetype);
}

// 上傳到 Cloudinary 前先在後端壓縮：手機原圖動輒 5~12MB，壓完通常只剩幾百 KB
async function compressImage(buffer, { heic = false } = {}) {
  // sharp 預編譯版本讀不了 HEIC（專利問題），iPhone 照片要先轉成 JPEG
  if (heic) {
    buffer = await heicConvert({ buffer, format: "JPEG", quality: 0.9 });
  }

  const image = sharp(buffer, { animated: true })
    .rotate() // 依 EXIF 方向轉正；輸出時 EXIF（含 GPS 位置）會被拿掉
    .resize(MAX_DIMENSION, MAX_DIMENSION, { fit: "inside", withoutEnlargement: true });

  const { format, hasAlpha, pages = 1 } = await sharp(buffer).metadata();

  // 動態 GIF、有透明背景的圖（PNG 去背 logo 之類）轉 WebP 才不會失去動畫或透明；其他一律轉 JPEG
  if (pages > 1 || hasAlpha || format === "gif") {
    return image.webp({ quality: 85 }).toBuffer();
  }
  return image.jpeg({ quality: 85, mozjpeg: true }).toBuffer();
}

module.exports = { compressImage, isHeic };
