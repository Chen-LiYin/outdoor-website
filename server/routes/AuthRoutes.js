const crypto = require("crypto");
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 登入一次維持 7 天

// 同一個 IP 15 分鐘內最多試 10 次，避免被人一直猜密碼
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "嘗試太多次了，請 15 分鐘後再試" },
});

// 用固定長度的雜湊比對帳號，比對時間不會因為猜對幾個字而不同
function sameText(a, b) {
  const hash = (s) => crypto.createHash("sha256").update(String(s)).digest();
  return crypto.timingSafeEqual(hash(a), hash(b));
}

router.post("/login", loginLimiter, async (req, res) => {
  const { ADMIN_USERNAME, ADMIN_PASSWORD_HASH, JWT_SECRET } = process.env;
  if (!ADMIN_USERNAME || !ADMIN_PASSWORD_HASH || !JWT_SECRET) {
    return res.status(500).json({
      message: "後台帳號還沒設定，請在 server 資料夾執行 npm run set-admin",
    });
  }

  const { username = "", password = "" } = req.body || {};
  const usernameOk = sameText(username, ADMIN_USERNAME);
  // 帳號錯也照樣跑一次 bcrypt，回應時間才不會洩漏「帳號對不對」
  const passwordOk = await bcrypt.compare(String(password), ADMIN_PASSWORD_HASH);
  if (!usernameOk || !passwordOk) {
    return res.status(401).json({ message: "帳號或密碼錯誤" });
  }

  const token = jwt.sign({ sub: "admin" }, JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: TOKEN_TTL_SECONDS,
  });
  res.json({ token, maxAge: TOKEN_TTL_SECONDS });
});

// 前端用來確認登入是否還有效
router.get("/me", requireAdmin, (req, res) => {
  res.json({ ok: true });
});

module.exports = router;
