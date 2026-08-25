const multer = require("multer");
const path = require("path");
const fs = require("fs");

function makeStorage(subdir) {
  const dest = path.join(__dirname, "..", "uploads", subdir);
  fs.mkdirSync(dest, { recursive: true });

  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, dest),
    filename: (req, file, cb) => {
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      cb(null, `${unique}${path.extname(file.originalname)}`);
    },
  });
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

// 圖片用 memoryStorage：先進記憶體，讓 route 有機會判斷是不是 HEIC 需要轉檔，再決定怎麼寫檔
const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    const isHeic = /\.hei[cf]$/i.test(file.originalname) || /heic|heif/i.test(file.mimetype);
    if (!file.mimetype.startsWith("image/") && !isHeic) {
      return cb(new Error("只接受圖片檔案"));
    }
    cb(null, true);
  },
});

const uploadGpx = multer({
  storage: makeStorage("gpx"),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    if (!file.originalname.toLowerCase().endsWith(".gpx")) {
      return cb(new Error("只接受 .gpx 檔案"));
    }
    cb(null, true);
  },
});

module.exports = { uploadImage, uploadGpx, IMAGE_UPLOAD_DIR: path.join(__dirname, "..", "uploads", "images") };
