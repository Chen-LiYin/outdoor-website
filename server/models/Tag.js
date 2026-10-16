const mongoose = require('mongoose');

// 文章的 tags 欄位存的是 value（不會變的代碼），畫面上顯示 label；
// 所以改標籤名稱或顏色時，所有文章會自動跟著變，不用一篇篇改
const TagSchema = new mongoose.Schema(
  {
    value: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    color: {
      type: String,
      default: '#ad864c',
      match: /^#[0-9a-fA-F]{6}$/,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

const Tag = mongoose.model('Tag', TagSchema);

module.exports = Tag;
