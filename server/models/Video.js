const mongoose = require("mongoose");

// 山行頻道的 YouTube 影片
const videoSchema = new mongoose.Schema(
  {
    // YouTube 影片 ID（網址 watch?v= 後面那串），嵌入和縮圖都用它組網址
    videoId: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Video", videoSchema);
