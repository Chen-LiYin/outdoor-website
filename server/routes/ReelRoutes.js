const express = require("express");
const router = express.Router();
const Reel = require("../models/Reel");

// 接受 https://www.instagram.com/reel/XXXX/?igsh=...、/reels/XXXX、/p/XXXX，也接受帳號在中間的 /帳號/reel/XXXX
const IG_URL = /instagram\.com\/(?:[\w.]+\/)?(reels?|p)\/([\w-]+)/i;

router.get("/", async (req, res) => {
  try {
    const reels = await Reel.find().sort({ order: 1, createdAt: -1 });
    res.status(200).json(reels);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const match = String(req.body.url || "").match(IG_URL);
    if (!match) {
      return res.status(400).json({ message: "請貼上 Instagram Reels 或貼文的網址" });
    }
    const [, kind, shortcode] = match;
    if (await Reel.exists({ shortcode })) {
      return res.status(400).json({ message: "這支已經加過了" });
    }
    // 新加的排最前面
    const first = await Reel.findOne().sort({ order: 1 });
    const reel = await Reel.create({
      shortcode,
      kind: kind.toLowerCase() === "p" ? "p" : "reel",
      caption: req.body.caption || "",
      order: first ? first.order - 1 : 0,
    });
    res.status(201).json(reel);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.put("/order", async (req, res) => {
  try {
    const { ids } = req.body;
    await Reel.bulkWrite(
      ids.map((id, index) => ({ updateOne: { filter: { _id: id }, update: { order: index } } })),
    );
    res.status(200).json({ message: "順序已更新" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// 修改說明文字
router.patch("/:id", async (req, res) => {
  try {
    const reel = await Reel.findByIdAndUpdate(
      req.params.id,
      { caption: req.body.caption ?? "" },
      { new: true, runValidators: true },
    );
    if (!reel) return res.status(404).json({ message: "找不到這支影片" });
    res.status(200).json(reel);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const reel = await Reel.findByIdAndDelete(req.params.id);
    if (!reel) return res.status(404).json({ message: "找不到這支影片" });
    res.status(200).json(reel);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
