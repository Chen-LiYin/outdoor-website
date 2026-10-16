const express = require("express");
const path = require("path");
const cors = require("cors");
const connectDB = require("./config/db");
const articleRoutes = require("./routes/ArticleRoutes"); // import the article routes
const videoRoutes = require("./routes/VideoRoutes");
const photoRoutes = require("./routes/PhotoRoutes");
const qaRoutes = require("./routes/QARoutes");
const uploadRoutes = require("./routes/UploadRoutes");
const { router: tagRoutes, seedDefaultTags } = require("./routes/TagRoutes");
require("dotenv").config();

const app = express();

//connect to mongodb
connectDB().then(seedDefaultTags);

//Middleware
app.use(cors());
app.use(express.json({ limit: "2mb" })); // 文章內容是 HTML 純文字，2mb 綽綽有餘；真正的圖片走 /api/uploads

//static file serving for uploaded images/gpx
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

//Routes
app.use("/api/articles", articleRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/photos", photoRoutes);
app.use("/api/qas", qaRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/tags", tagRoutes);

//start the server
const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
