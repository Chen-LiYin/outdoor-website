const express = require("express");
const Article = require("../models/Article");
const { isAdmin } = require("../middleware/auth");
const { notifyArticleChange } = require("../utils/indexNow");
const Tag = require("../models/Tag");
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

// 網址代稱：空字串代表「不設定」（回傳 undefined，存檔時拿掉這個欄位）
function cleanSlug(input) {
  const slug = String(input ?? "").trim().toLowerCase();
  return slug || undefined;
}

// 網址上的可以是文章 id（舊網址 /ArticleDetail/6adf…）或網址代稱（/posts/dolomites-…）
function articleQuery(idOrSlug) {
  return /^[0-9a-f]{24}$/i.test(idOrSlug) ? { _id: idOrSlug } : { slug: String(idOrSlug).toLowerCase() };
}

// 存檔失敗時，網址代稱重複要給看得懂的訊息
function saveErrorMessage(error) {
  if (error?.code === 11000 && error.keyPattern?.slug) return "這個網址代稱已經被其他文章使用，請換一個";
  return error.message;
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

// ───────── 搜尋文章 ─────────

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// 文章內文是 HTML，搜尋結果的摘錄要用純文字
function htmlToText(html) {
  return String(html ?? "")
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

// 從內文找出第一個關鍵字出現的地方，前後各取一段當摘錄（找不到就用簡介開頭）
function makeSnippet(text, words, fallback) {
  const lower = text.toLowerCase();
  let at = -1;
  for (const w of words) {
    const i = lower.indexOf(w.toLowerCase());
    if (i >= 0 && (at < 0 || i < at)) at = i;
  }
  if (at < 0) return String(fallback ?? "").replace(/\s+/g, " ").slice(0, 120);
  const start = Math.max(0, at - 40);
  const end = Math.min(text.length, at + 100);
  return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
}

// GET /api/articles/search?q=多洛米蒂 健行
// 用空白分開的每個關鍵字都要出現（標題、簡介、內文、標籤名稱任一處都算），只搜已發布的文章。
// 標題命中排最前面，再來是標籤、簡介、內文；同分的新文章在前
// 要放在 /:id 前面，"search" 才不會被當成文章 id
router.get("/search", async (req, res) => {
  try {
    const q = String(req.query.q ?? "").trim().slice(0, 60);
    const words = q.split(/\s+/).filter(Boolean).slice(0, 5);
    if (!words.length) return res.json([]);

    // 標籤存的是代碼（例如 europe），讀者搜的是名稱（歐洲行），先把名稱對應回代碼
    const tags = await Tag.find().select("value label").lean();

    const conditions = words.map((w) => {
      const re = new RegExp(escapeRegex(w), "i");
      const tagValues = tags.filter((t) => re.test(t.label) || re.test(t.value)).map((t) => t.value);
      return {
        $or: [
          { title: re },
          { summary: re },
          { content: re },
          ...(tagValues.length ? [{ tags: { $in: tagValues } }] : []),
        ],
      };
    });

    const articles = await Article.find({ status: "published", $and: conditions })
      .select("title slug summary image tags start_date end_date content")
      .sort({ start_date: -1 })
      .limit(50)
      .lean();

    const tagLabel = (v) => tags.find((t) => t.value === v)?.label ?? v;
    const results = articles.map((a) => {
      const text = htmlToText(a.content);
      const labels = (a.tags ?? []).map(tagLabel).join(" ");
      let score = 0;
      for (const w of words) {
        const lw = w.toLowerCase();
        if (a.title.toLowerCase().includes(lw)) score += 10;
        if (labels.toLowerCase().includes(lw)) score += 5;
        if (String(a.summary ?? "").toLowerCase().includes(lw)) score += 3;
        if (text.toLowerCase().includes(lw)) score += 1;
      }
      const { content, ...rest } = a; // 內文很大，不回傳，只回傳摘錄
      return { ...rest, snippet: makeSnippet(text, words, a.summary), score };
    });
    // sort 是穩定排序：同分時維持上面「新文章在前」的順序
    results.sort((x, y) => y.score - x.score);
    res.json(results);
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
    const article = await Article.findOne(articleQuery(req.params.id)).select("tags").lean();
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
    const article = await Article.findOne(articleQuery(req.params.id)).lean();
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
    slug: cleanSlug(req.body.slug),
  });
  try {
    const newArticle = await article.save();
    res.status(201).json(newArticle);
    notifyArticleChange(null, newArticle); // 發布的話通知搜尋引擎（在背景送，不拖慢存檔）
  } catch (error) {
    res.status(400).json({ message: saveErrorMessage(error) });
  }
});

//update an article
router.patch("/:id", async (req, res) => {
  try {
    const article = await Article.findById(req.params.id);
    if (!article) return res.status(404).json({ message: "Article not found" });
    // 記下存檔前的狀態和網址：從已發布改成草稿、或改了網址代稱，也要通知搜尋引擎
    const before = { _id: article._id, slug: article.slug, status: article.status };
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
    // 舊版前端沒送 slug 就不要動；送空字串代表清掉
    if (req.body.slug !== undefined) article.slug = cleanSlug(req.body.slug);
    const updatedArticle = await article.save();
    res.json(updatedArticle);
    notifyArticleChange(before, updatedArticle);
  } catch (error) {
    res.status(400).json({ message: saveErrorMessage(error) });
  }
});

//delete an article
router.delete("/:id", async (req, res) => {
  try {
    const article = await Article.findByIdAndDelete(req.params.id);
    if (!article) return res.status(404).json({ message: "Article not found" });
    res.json({ message: "Article deleted" });
    notifyArticleChange(article, null); // 公開過的文章被刪掉，讓搜尋引擎知道這頁沒了
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
