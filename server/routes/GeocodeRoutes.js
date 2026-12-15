const express = require("express");
const { requireAdmin } = require("../middleware/auth");
const router = express.Router();

// 後台「文章地圖」搜尋地名用：轉送到 OpenStreetMap 的 Nominatim 查座標。
// - 只有登入後才能用（GET 預設是公開的，這裡要自己擋）
// - Nominatim 是免費服務，規定每秒最多 1 次、要帶可辨識的 User-Agent，所以這裡排隊＋快取
// - 查到的座標會在後台確認後存進文章，讀者看文章時不會再查
const cache = new Map(); // 同一個關鍵字查過就不再問一次（伺服器重啟才清掉）
let lastCall = 0;

router.get("/", requireAdmin, async (req, res) => {
  const q = String(req.query.q ?? "").trim().slice(0, 120);
  if (!q) return res.json([]);
  if (cache.has(q)) return res.json(cache.get(q));

  const wait = Math.max(0, lastCall + 1100 - Date.now());
  lastCall = Date.now() + wait;
  if (wait) await new Promise((r) => setTimeout(r, wait));

  try {
    const url =
      "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&addressdetails=0&q=" +
      encodeURIComponent(q);
    const r = await fetch(url, {
      headers: {
        "User-Agent": "outdoor-blog-geocoder/1.0",
        "Accept-Language": "zh-TW,en",
      },
    });
    if (!r.ok) throw new Error(`Nominatim ${r.status}`);
    const data = await r.json();
    const results = data.map((d) => ({
      name: d.name || d.display_name.split(",")[0],
      label: d.display_name,
      lat: Number(d.lat),
      lng: Number(d.lon),
      type: d.type,
    }));
    cache.set(q, results);
    if (cache.size > 500) cache.delete(cache.keys().next().value);
    res.json(results);
  } catch (err) {
    res.status(502).json({ message: "地名搜尋暫時無法使用，可以改用「在地圖上點選」新增" });
  }
});

module.exports = router;
