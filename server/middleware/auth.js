const jwt = require("jsonwebtoken");

// 後台只有一組帳號，登入成功會拿到一張 JWT；之後的請求放在 Authorization: Bearer <token>
function readToken(req) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
}

function isAdmin(req) {
  const token = readToken(req);
  const secret = process.env.JWT_SECRET;
  if (!token || !secret) return false;
  try {
    jwt.verify(token, secret, { algorithms: ["HS256"] });
    return true;
  } catch {
    return false; // 過期、被竄改、secret 換過 → 一律當作沒登入
  }
}

function requireAdmin(req, res, next) {
  if (isAdmin(req)) return next();
  res.status(401).json({ message: "請先登入" });
}

module.exports = { isAdmin, requireAdmin };
