const multer = require("multer");

// 圖片會先在後端壓縮才傳到 Cloudinary，所以可以收比 Cloudinary 10MB 上限更大的手機原圖
const MAX_IMAGE_SIZE = 30 * 1024 * 1024; // 30MB
const MAX_GPX_SIZE = 10 * 1024 * 1024; // 10MB（Cloudinary 免費方案 raw 檔上限）

// 檔案先放記憶體，再由 route 直接串流上傳到 Cloudinary，不落地到本機硬碟
const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_SIZE },
  fileFilter: (req, file, cb) => {
    const isHeic = /\.hei[cf]$/i.test(file.originalname) || /heic|heif/i.test(file.mimetype);
    if (!file.mimetype.startsWith("image/") && !isHeic) {
      return cb(new Error("只接受圖片檔案"));
    }
    cb(null, true);
  },
});

const uploadGpx = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_GPX_SIZE },
  fileFilter: (req, file, cb) => {
    if (!file.originalname.toLowerCase().endsWith(".gpx")) {
      return cb(new Error("只接受 .gpx 檔案"));
    }
    cb(null, true);
  },
});

module.exports = { uploadImage, uploadGpx };
