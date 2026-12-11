import type { NextApiRequest, NextApiResponse } from "next";
import { GoogleGenAI } from "@google/genai";
import { checkSession } from "../../../lib/api";
import { TOKEN_COOKIE } from "../../../lib/authToken";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // 只有登入的人能用 AI 產生文字，不然部署後任何人都能拿你的 Gemini 額度來用
  const token = req.cookies[TOKEN_COOKIE];
  if (!token || !(await checkSession(token))) {
    return res.status(401).json({ error: "請先登入" });
  }

  const { prompt } = req.body ?? {};

  if (!prompt || typeof prompt !== "string") {
    return res.status(400).json({ error: "缺少 prompt" });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: "伺服器尚未設定 GEMINI_API_KEY" });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        systemInstruction:
          "你是戶外登山網站的文章寫手，請用繁體中文撰寫內容，語氣自然、適合部落格文章閱讀，不要加上多餘的標題或前後綴說明，直接輸出正文。",
        temperature: 0.8,
        maxOutputTokens: 8192,
      },
    });

    const text = response.text;

    if (!text) {
      return res.status(502).json({ error: "AI 沒有回傳內容，請再試一次" });
    }

    const finishReason = response.candidates?.[0]?.finishReason;
    if (finishReason === "MAX_TOKENS") {
      console.warn("Gemini generate: output truncated by MAX_TOKENS");
    }

    return res.status(200).json({ text, truncated: finishReason === "MAX_TOKENS" });
  } catch (err: any) {
    console.error("Gemini generate error:", err);
    return res.status(502).json({ error: err?.message ?? "AI 生成失敗" });
  }
}
