export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

export interface Article {
  _id: string;
  title: string;
  start_date: string;
  end_date: string;
  summary: string;
  image: string;
  tags: string[];
  gpx_file?: string;
  content: string;
  status: "draft" | "published";
  createdAt: string;
  updatedAt: string;
}

export interface ArticlePayload {
  title: string;
  start_date: string;
  end_date: string;
  summary: string;
  image: string;
  tags: string[];
  gpx_file?: string;
  content: string;
  status: "draft" | "published";
}

// 所有 API 呼叫的共用入口：組 URL、處理 JSON body、統一錯誤處理都在這裡做一次
async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; query?: Record<string, string | undefined> } = {},
): Promise<T> {
  const { method = "GET", body, query } = options;

  const qs = query
    ? Object.entries(query)
        .filter(([, v]) => v)
        .map(([k, v]) => `${k}=${encodeURIComponent(v!)}`)
        .join("&")
    : "";

  const res = await fetch(`${API_URL}${path}${qs ? `?${qs}` : ""}`, {
    method,
    headers: body instanceof FormData ? undefined : { "Content-Type": "application/json" },
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || "發生錯誤，請稍後再試");
  }
  return data;
}

export const getArticles = (params?: { status?: string; tag?: string }) =>
  apiRequest<Article[]>("/api/articles", { query: params });

export const getArticle = (id: string) =>
  apiRequest<Article>(`/api/articles/${id}`);

export const getRelatedArticles = (id: string) =>
  apiRequest<Article[]>(`/api/articles/${id}/related`);

export const createArticle = (payload: ArticlePayload) =>
  apiRequest<Article>("/api/articles", { method: "POST", body: payload });

export const updateArticle = (id: string, payload: ArticlePayload) =>
  apiRequest<Article>(`/api/articles/${id}`, { method: "PATCH", body: payload });

export const deleteArticle = (id: string) =>
  apiRequest<void>(`/api/articles/${id}`, { method: "DELETE" });

async function uploadFile(file: File, endpoint: string): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  const data = await apiRequest<{ url: string }>(`/api/uploads/${endpoint}`, {
    method: "POST",
    body: formData,
  });
  // Cloudinary 回傳的是完整網址；舊的本機上傳是 /uploads/... 相對路徑，才需要補上後端網址
  return /^https?:\/\//.test(data.url) ? data.url : `${API_URL}${data.url}`;
}

export const uploadImage = (file: File) => uploadFile(file, "image");
export const uploadGpx = (file: File) => uploadFile(file, "gpx");

export interface Tag {
  _id: string;
  value: string;
  label: string;
  color: string;
  order: number;
  articleCount: number;
  // 網站頁面會用到的標籤（例如日常隨筆頁的 diary），不能刪除
  protected: boolean;
}

export interface TagPayload {
  label: string;
  color: string;
}

export const getTags = () => apiRequest<Tag[]>("/api/tags");

export const createTag = (payload: TagPayload) =>
  apiRequest<Tag>("/api/tags", { method: "POST", body: payload });

export const updateTag = (id: string, payload: TagPayload) =>
  apiRequest<Tag>(`/api/tags/${id}`, { method: "PATCH", body: payload });

export const deleteTag = (id: string) =>
  apiRequest<void>(`/api/tags/${id}`, { method: "DELETE" });

export const reorderTags = (ids: string[]) =>
  apiRequest<void>("/api/tags/order", { method: "PUT", body: { ids } });

export interface Reel {
  _id: string;
  shortcode: string;
  kind: "reel" | "p";
  caption: string;
  order: number;
}

export const getReels = () => apiRequest<Reel[]>("/api/reels");

export const createReel = (payload: { url: string; caption?: string }) =>
  apiRequest<Reel>("/api/reels", { method: "POST", body: payload });

export const updateReelCaption = (id: string, caption: string) =>
  apiRequest<Reel>(`/api/reels/${id}`, { method: "PATCH", body: { caption } });

export const deleteReel = (id: string) =>
  apiRequest<void>(`/api/reels/${id}`, { method: "DELETE" });

export const reorderReels = (ids: string[]) =>
  apiRequest<void>("/api/reels/order", { method: "PUT", body: { ids } });
