const express = require("express");
const fs = require("fs/promises");
const path = require("path");
const heicConvert = require("heic-convert");
const { uploadImage, uploadGpx, IMAGE_UPLOAD_DIR } = require("../middleware/upload");
const router = express.Router();

router.post("/image", (req, res) => {
  uploadImage.single("file")(req, res, async (err) => {
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file) return res.status(400).json({ message: "沒有收到檔案" });

    const isHeic =
      /\.hei[cf]$/i.test(req.file.originalname) || /heic|heif/i.test(req.file.mimetype);

    try {
      let buffer = req.file.buffer;
      let ext = path.extname(req.file.originalname) || ".jpg";

      if (isHeic) {
        // 瀏覽器不會顯示 HEIC，統一轉成 JPEG 再存
        buffer = await heicConvert({ buffer, format: "JPEG", quality: 0.9 });
        ext = ".jpg";
      }

      const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
      await fs.mkdir(IMAGE_UPLOAD_DIR, { recursive: true });
      await fs.writeFile(path.join(IMAGE_UPLOAD_DIR, filename), buffer);

      res.status(201).json({ url: `/uploads/images/${filename}` });
    } catch (e) {
      res.status(500).json({ message: "圖片處理失敗：" + e.message });
    }
  });
});

router.post("/gpx", (req, res) => {
  uploadGpx.single("file")(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message });
    if (!req.file) return res.status(400).json({ message: "沒有收到檔案" });
    res.status(201).json({ url: `/uploads/gpx/${req.file.filename}` });
  });
});

module.exports = router;
