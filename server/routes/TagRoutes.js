const express = require("express");
const router = express.Router();
const Tag = require("../models/Tag");
const Article = require("../models/Article");

// 原本寫死在前端 lib/tags.ts 的標籤；資料庫沒有任何標籤時自動建立，舊文章的 tags 才對得起來
const DEFAULT_TAGS = [
  { value: "intermediate", label: "中級山" },
  { value: "high", label: "高山" },
  { value: "intermediate_to_high", label: "中級山上高山" },
  { value: "knowledge", label: "知識" },
  { value: "outdoor", label: "戶外專題" },
  { value: "greek", label: "溯溪" },
  { value: "climb", label: "攀岩" },
  { value: "diary", label: "日常隨筆" },
];

// 這些 value 被頁面拿來篩文章（日常隨筆頁用 diary、歐洲日誌頁用 europe、潛行日誌頁用 diving），刪掉頁面就會空掉
const PROTECTED_VALUES = ["diary", "europe", "diving"];

// 頁面專用的標籤：不管資料庫裡有沒有，啟動時都確保存在（已經有的不會被改動）
// 潛行日誌頁用 diving、歐洲日誌頁用 europe
const PAGE_TAGS = [
  { value: "europe", label: "歐洲行" },
  { value: "diving", label: "潛水" },
];

async function seedDefaultTags() {
  if ((await Tag.estimatedDocumentCount()) === 0) {
    await Tag.insertMany(DEFAULT_TAGS.map((tag, index) => ({ ...tag, order: index })));
    console.log("已建立預設標籤");
  }
  for (const tag of PAGE_TAGS) {
    if (await Tag.exists({ value: tag.value })) continue;
    const last = await Tag.findOne().sort({ order: -1 });
    try {
      await Tag.create({ ...tag, order: last ? last.order + 1 : 0 });
      console.log(`已建立「${tag.label}」標籤`);
    } catch (error) {
      // 已經有同名但代碼不同的標籤：不覆蓋，提醒一下就好
      console.warn(`無法建立「${tag.label}」標籤：${error.message}`);
    }
  }
}

function duplicateLabelMessage(error) {
  return error.code === 11000 ? "已經有同名的標籤了" : error.message;
}

// 取得所有標籤（依 order 排序），順便附上每個標籤被幾篇文章使用
router.get("/", async (req, res) => {
  try {
    const [tags, counts] = await Promise.all([
      Tag.find().sort({ order: 1, createdAt: 1 }).lean(),
      Article.aggregate([{ $unwind: "$tags" }, { $group: { _id: "$tags", count: { $sum: 1 } } }]),
    ]);
    const countMap = Object.fromEntries(counts.map((c) => [c._id, c.count]));
    res.status(200).json(
      tags.map((tag) => ({
        ...tag,
        articleCount: countMap[tag.value] || 0,
        protected: PROTECTED_VALUES.includes(tag.value),
      })),
    );
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 新增標籤：value 由後端自動產生，使用者只需要取名字跟選顏色
router.post("/", async (req, res) => {
  try {
    const { label, color } = req.body;
    const last = await Tag.findOne().sort({ order: -1 });
    const tag = await Tag.create({
      value: `tag_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      label,
      color,
      order: last ? last.order + 1 : 0,
    });
    res.status(201).json({ ...tag.toObject(), articleCount: 0, protected: false });
  } catch (error) {
    res.status(400).json({ message: duplicateLabelMessage(error) });
  }
});

// 一次更新所有標籤的順序：body 是依新順序排好的 _id 陣列
router.put("/order", async (req, res) => {
  try {
    const { ids } = req.body;
    await Tag.bulkWrite(
      ids.map((id, index) => ({ updateOne: { filter: { _id: id }, update: { order: index } } })),
    );
    res.status(200).json({ message: "順序已更新" });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// 修改名稱或顏色（value 不能改，改了舊文章就對不上了）
router.patch("/:id", async (req, res) => {
  try {
    const { label, color } = req.body;
    const tag = await Tag.findByIdAndUpdate(
      req.params.id,
      { label, color },
      { new: true, runValidators: true },
    );
    if (!tag) return res.status(404).json({ message: "找不到這個標籤" });
    res.status(200).json(tag);
  } catch (error) {
    res.status(400).json({ message: duplicateLabelMessage(error) });
  }
});

// 刪除標籤：還有文章在用、或是系統用到的標籤不給刪，避免文章上出現一串看不懂的代碼
router.delete("/:id", async (req, res) => {
  try {
    const tag = await Tag.findById(req.params.id);
    if (!tag) return res.status(404).json({ message: "找不到這個標籤" });
    if (PROTECTED_VALUES.includes(tag.value)) {
      return res.status(400).json({ message: `「${tag.label}」是網站頁面會用到的標籤，不能刪除` });
    }
    const articleCount = await Article.countDocuments({ tags: tag.value });
    if (articleCount > 0) {
      return res
        .status(400)
        .json({ message: `還有 ${articleCount} 篇文章使用「${tag.label}」，請先從文章中移除這個標籤` });
    }
    await tag.deleteOne();
    res.status(200).json({ message: "標籤已刪除" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = { router, seedDefaultTags };
