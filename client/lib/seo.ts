// 全站 SEO 共用設定。正式上線時在 .env 設定 NEXT_PUBLIC_SITE_URL 為正式網域（結尾不要加 /）
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const SITE_NAME = "Jerry's Diary";
export const DEFAULT_TITLE = "Jerry's Diary — 登山、戶外活動的旅程紀錄";
export const DEFAULT_DESCRIPTION =
  "Jerry's Diary — 分享登山、戶外活動的旅程紀錄與資訊";
export const DEFAULT_OG_IMAGE = "/og-image.png";

// og:image、canonical 這類 meta 一定要是完整網址，社群平台不吃相對路徑
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

/** 文章的網址：有設定網址代稱就用 /posts/代稱，沒有就用舊的 /ArticleDetail/文章id */
export function articlePath(article: { _id: string; slug?: string | null }): string {
  return article.slug ? `/posts/${article.slug}` : `/ArticleDetail/${article._id}`;
}
