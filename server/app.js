const express = require("express");
const path = require("path");
const cors = require("cors");
const compression = require("compression");
const connectDB = require("./config/db");
const articleRoutes = require("./routes/ArticleRoutes"); // import the article routes
const videoRoutes = require("./routes/VideoRoutes");
const qaRoutes = require("./routes/QARoutes");
const uploadRoutes = require("./routes/UploadRoutes");
const reelRoutes = require("./routes/ReelRoutes");
const { router: tagRoutes, seedDefaultTags } = require("./routes/TagRoutes");
const authRoutes = require("./routes/AuthRoutes");
const geocodeRoutes = require("./routes/GeocodeRoutes");
const { requireAdmin } = require("./middleware/auth");
require("dotenv").config();

const app = express();

// 部署在 Render / Railway 這類有反向代理的平台時，在環境變數設 TRUST_PROXY=1，
// 登入次數限制才會用讀者真正的 IP（本機開發不用設）
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);

if (!process.env.JWT_SECRET || !process.env.ADMIN_PASSWORD_HASH) {
  console.warn("⚠️  後台帳號還沒設定，無法登入。請在 server 資料夾執行：npm run set-admin");
}

//connect to mongodb
connectDB().then(seedDefaultTags);

//Middleware
// 只允許自己的前端網站呼叫 API：部署時在環境變數設 CORS_ORIGIN=https://你的網域（多個用逗號分隔）
// 沒設定時（本機開發）全部允許
app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim()) : true,
  }),
);
// 回應先壓縮（gzip）再送出，文章內容這種大段 HTML 可以縮小到原本的 1/4 左右
app.use(compression());
app.use(express.json({ limit: "2mb" })); // 文章內容是 HTML 純文字，2mb 綽綽有餘；真正的圖片走 /api/uploads

//static file serving for uploaded images/gpx
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// 權限：所有 API 都可以「讀」（GET），但新增、修改、刪除、上傳都要先登入
// 唯一的例外是登入本身
app.use("/api", (req, res, next) => {
  if (req.method === "GET" || req.method === "OPTIONS" || req.path === "/auth/login") {
    return next();
  }
  return requireAdmin(req, res, next);
});

// 健康檢查：給部署平台和定時喚醒服務（例如 UptimeRobot）用，不碰資料庫，回應很快
app.get("/healthz", (req, res) => res.send("ok"));

//Routes
app.use("/api/auth", authRoutes);
app.use("/api/articles", articleRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/qas", qaRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/tags", tagRoutes);
app.use("/api/reels", reelRoutes);
app.use("/api/geocode", geocodeRoutes);

//start the server
const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
