const mongoose = require('mongoose');

// 文章地圖上的一個地點（後台「文章地圖」區塊編輯）
const PlaceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
    day: { type: Number, default: 1, min: 1, max: 60 }, // 第幾天：決定顏色和路線分段
    anchor: { type: String, trim: true, maxlength: 200 }, // 綁在文章哪個標題底下（標題文字）
    note: { type: String, trim: true, maxlength: 200 },
  },
  { _id: false },
);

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
    // 文章地圖的地點；依照天數、再依照行程順序排列（陣列順序就是地圖上的編號）
    places: {
      type: [PlaceSchema],
      default: undefined, // 沒設定過就不存這個欄位（前台用 undefined 判斷「還沒編輯過地點」）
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
