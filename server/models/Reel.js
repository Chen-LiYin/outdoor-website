const mongoose = require("mongoose");

// 日常隨筆頁要嵌入的 IG Reels / 貼文
const reelSchema = new mongoose.Schema(
  {
    // IG 網址裡 /reel/ 後面那串代碼，嵌入時用它組出網址
    shortcode: { type: String, required: true, unique: true },
    // reel 或 p（一般貼文），網址格式不同
    kind: { type: String, enum: ["reel", "p"], default: "reel" },
    caption: { type: String, trim: true, default: "" }, // 顯示在影片下方的說明，像文章圖片的 ▲ 註解
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Reel", reelSchema);
