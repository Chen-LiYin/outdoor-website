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

const Article = mongoose.model('Article', ArticleSchema);

module.exports = Article;
