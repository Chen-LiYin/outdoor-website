const express = require("express");
const Article = require("../models/Article");
const { isAdmin } = require("../middleware/auth");
const router = express.Router();

// 後台送來的地點清單：只留需要的欄位、座標必須是合理的數字，最多 100 個；
// 不是陣列（例如舊版前端沒送這個欄位）就回傳 undefined，代表「不要動原本的地點」
function cleanPlaces(input) {
  if (!Array.isArray(input)) return undefined;
  return input
    .slice(0, 100)
    .map((p) => ({
      name: String(p?.name ?? "").trim().slice(0, 120),
      lat: Number(p?.lat),
      lng: Number(p?.lng),
      day: Math.min(60, Math.max(1, Math.round(Number(p?.day) || 1))),
      anchor: p?.anchor ? String(p.anchor).trim().slice(0, 200) : undefined,
      note: p?.note ? String(p.note).trim().slice(0, 200) : undefined,
    }))
    .filter(
      (p) =>
        p.name &&
        Number.isFinite(p.lat) && Math.abs(p.lat) <= 90 &&
        Number.isFinite(p.lng) && Math.abs(p.lng) <= 180,
    )
    // 依天數排序（同一天維持原本的順序），地圖上的編號才會照著行程走
    .map((p, i) => ({ p, i }))
    .sort((a, b) => a.p.day - b.p.day || a.i - b.i)
    .map(({ p }) => p);
}

// get all articles (optionally filter by status / tag)
router.get("/", async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    // 沒登入只看得到已發布的文章，草稿不會外流
    if (!isAdmin(req)) {
      if (req.query.status && req.query.status !== "published") return res.json([]);
      filter.status = "published";
    }
    if (req.query.tag) filter.tags = req.query.tag;
    // 列表只需要標題、摘要、封面這些欄位，完整內文（content）很大，不用一起送；
    // lean() 直接回傳純資料，省掉 Mongoose 把每筆包成物件的時間
    const articles = await Article.find(filter).select("-content").sort({ start_date: -1 }).lean();
    res.json(articles);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 首頁釘選的文章（依釘選順序）；沒登入只會拿到已發布的
// 要放在 /:id 前面，"pinned" 才不會被當成文章 id
router.get("/pinned", async (req, res) => {
  try {
    const filter = { pin_order: { $ne: null } };
    if (!isAdmin(req)) filter.status = "published";
    const articles = await Article.find(filter).select("-content").sort({ pin_order: 1 }).lean();
    res.json(articles);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 設定首頁釘選：送來的 ids 就是完整的釘選清單和順序，不在清單裡的一律取消釘選
// （修改類的請求在 app.js 已經統一要求登入）
router.put("/pinned", async (req, res) => {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids.map(String) : null;
    if (!ids) return res.status(400).json({ message: "ids 必須是陣列" });
    await Article.updateMany(
      { pin_order: { $ne: null }, _id: { $nin: ids } },
      { $set: { pin_order: null } },
      { timestamps: false },
    );
    if (ids.length) {
      await Article.bulkWrite(
        ids.map((id, index) => ({
          updateOne: { filter: { _id: id }, update: { $set: { pin_order: index } }, timestamps: false },
        })),
      );
    }
    res.json({ message: "釘選已更新" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// get related articles (must come before /:id so "related" isn't parsed as an id)
router.get("/:id/related", async (req, res) => {
  try {
    const article = await Article.findById(req.params.id).select("tags").lean();
    if (!article) return res.status(404).json({ message: "Article not found" });

    let related = await Article.find({
      _id: { $ne: article._id },
      status: "published",
      tags: { $in: article.tags },
    })
      .select("-content")
      .sort({ start_date: -1 })
      .limit(4)
      .lean();

    if (related.length === 0) {
      related = await Article.find({ _id: { $ne: article._id }, status: "published" })
        .select("-content")
        .sort({ start_date: -1 })
        .limit(4)
        .lean();
    }

    res.json(related);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

//get a single article by id
router.get("/:id", async (req, res) => {
  try {
    const article = await Article.findById(req.params.id).lean();
    // 草稿只有登入後才看得到；沒登入就當作不存在
    if (!article || (article.status !== "published" && !isAdmin(req))) {
      return res.status(404).json({ message: "Article not found" });
    }
    res.json(article);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

//create a new article
router.post("/", async (req, res) => {
  const article = new Article({
    title: req.body.title,
    start_date: req.body.start_date,
    end_date: req.body.end_date,
    summary: req.body.summary,
    image: req.body.image,
    tags: req.body.tags,
    gpx_file: req.body.gpx_file,
    content: req.body.content,
    status: req.body.status,
    places: cleanPlaces(req.body.places),
  });
  try {
    const newArticle = await article.save();
    res.status(201).json(newArticle);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

//update an article
router.patch("/:id", async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.status(404).json({ message: "Article not found" });
    article.title = req.body.title;
    article.start_date = req.body.start_date;
    article.end_date = req.body.end_date;
    article.summary = req.body.summary;
    article.image = req.body.image;
    article.tags = req.body.tags;
    article.gpx_file = req.body.gpx_file;
    article.content = req.body.content;
    article.status = req.body.status;
    const places = cleanPlaces(req.body.places);
    if (places !== undefined) article.places = places;
    const updatedArticle = await article.save();
    res.json(updatedArticle);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

//delete an article
router.delete("/:id", async (req, res) => {
  try {
    const article = await Article.findByIdAndDelete(req.params.id);
    if (!article) return res.status(404).json({ message: "Article not found" });
    res.json({ message: "Article deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
