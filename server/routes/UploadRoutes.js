const express = require("express");
const { uploadImage, uploadGpx } = require("../middleware/upload");
const { uploadImageBuffer, uploadRawBuffer, signVideoUpload } = require("../config/cloudinary");
const { compressImage, isHeic } = require("../utils/image");
const router = express.Router();

// 圖片先在後端壓縮（HEIC 轉檔、縮到 2000px、轉 JPEG/WebP）再傳到 Cloudinary
router.post("/image", (req, res) => {
  uploadImage.single("file")(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file) return res.status(400).json({ message: "沒有收到檔案" });

    try {
      const compressed = await compressImage(req.file.buffer, { heic: isHeic(req.file) });
      const url = await uploadImageBuffer(compressed);
      res.status(201).json({ url });
    } catch (e) {
      res.status(500).json({ message: "圖片上傳失敗：" + e.message });
    }
  });
});

router.post("/gpx", (req, res) => {
  uploadGpx.single("file")(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file) return res.status(400).json({ message: "沒有收到檔案" });

    try {
      const url = await uploadRawBuffer(req.file.buffer);
      res.status(201).json({ url });
    } catch (e) {
      res.status(500).json({ message: "GPX 上傳失敗：" + e.message });
    }
  });
});

// 影片上傳的簽名（瀏覽器拿著簽名直接傳到 Cloudinary，見 config/cloudinary.js 的說明）。
// 用 POST：app.js 規定 GET 以外的請求都要登入，只有管理者拿得到簽名
router.post("/video-signature", (req, res) => {
  res.json(signVideoUpload());
});

module.exports = router;
