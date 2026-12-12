const mongoose = require('mongoose');

const ArticleSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    start_date: {
      type: Date,
      required: true,
    },
    end_date: {
      type: Date,
      required: true,
    },
    summary: {
      type: String,
      required: true,
    },
    image: {
      type: String,
    },
    tags: {
      type: [String],
      default: [],
    },
    gpx_file: {
      type: String,
    },
    content: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published',
    },
    // 首頁釘選的順序：0 排第一，null 代表沒有釘選
    pin_order: {
      type: Number,
      default: null,
    },
  },
  { timestamps: true },
);

// 索引：讓「已發布＋依日期排序」「某個標籤的文章」「首頁釘選」這幾種查詢
// 不用把整個資料表掃一遍，文章變多時速度也不會變慢
ArticleSchema.index({ status: 1, start_date: -1 });
ArticleSchema.index({ tags: 1, start_date: -1 });
ArticleSchema.index({ pin_order: 1 });

const Article = mongoose.model('Article', ArticleSchema);

module.exports = Article;
