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
    // 網址代稱：/posts/dolomites-autumn-road-trip。只能用英文小寫、數字和「-」；
    // 不能是 24 碼的 16 進位字串，不然會跟文章 id 混在一起
    slug: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 80,
      match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, '網址代稱只能用英文小寫、數字和「-」'],
      validate: {
        validator: (v) => !/^[0-9a-f]{24}$/.test(v),
        message: '網址代稱不能是 24 碼的英數字（會跟文章 id 混淆）',
      },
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
// 網址代稱不能重複；還沒設定的文章沒有這個欄位（sparse），不會互相衝突
ArticleSchema.index({ slug: 1 }, { unique: true, sparse: true });

const Article = mongoose.model('Article', ArticleSchema);

module.exports = Article;
