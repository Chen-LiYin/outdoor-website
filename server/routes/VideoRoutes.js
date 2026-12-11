const express = require("express");
const router = express.Router();
const Video = require("../models/Video");

// 從各種 YouTube 網址取出影片 ID：
// youtube.com/watch?v=ID、youtu.be/ID、/embed/ID、/shorts/ID、/live/ID，或直接貼 ID
function parseVideoId(input) {
  const text = String(input || "").trim();
  if (/^[\w-]{11}$/.test(text)) return text;
  const match = text.match(
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/,
  );
  return match ? match[1] : null;
}

router.get("/", async (req, res) => {
  try {
    const videos = await Video.find().sort({ order: 1, createdAt: -1 });
    res.status(200).json(videos);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const videoId = parseVideoId(req.body.url);
    if (!videoId) return res.status(400).json({ message: "請貼上 YouTube 影片的網址" });
    const title = String(req.body.title || "").trim();
    if (!title) return res.status(400).json({ message: "請輸入影片標題" });
    if (await Video.exists({ videoId })) {
      return res.status(400).json({ message: "這支影片已經加過了" });
    }
    // 新加的排最前面
    const first = await Video.findOne().sort({ order: 1 });
    const video = await Video.create({ videoId, title, order: first ? first.order - 1 : 0 });
    res.status(201).json(video);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.put("/order", async (req, res) => {
  try {
    const { ids } = req.body;
    await Video.bulkWrite(
      ids.map((id, index) => ({ updateOne: { filter: { _id: id }, update: { order: index } } })),
    );
    res.status(200).json({ message: "順序已更新" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// 修改標題
router.patch("/:id", async (req, res) => {
  try {
    const title = String(req.body.title || "").trim();
    if (!title) return res.status(400).json({ message: "標題不能是空的" });
    const video = await Video.findByIdAndUpdate(req.params.id, { title }, { new: true });
    if (!video) return res.status(404).json({ message: "找不到這支影片" });
    res.status(200).json(video);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const video = await Video.findByIdAndDelete(req.params.id);
    if (!video) return res.status(404).json({ message: "找不到這支影片" });
    res.status(200).json(video);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
module.exports.parseVideoId = parseVideoId;
