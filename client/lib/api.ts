import type { MapPlace } from "./articlePlaces";
import { getToken, clearToken } from "./authToken";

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
  pin_order?: number | null; // 首頁釘選順序，null 代表沒釘選
  places?: MapPlace[]; // 文章地圖的地點（後台編輯文章的「文章地圖」區塊設定）
  slug?: string; // 網址代稱：/posts/代稱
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
  places?: MapPlace[];
  slug?: string; // 空字串代表不設定
}

// 所有 API 呼叫的共用入口：組 URL、處理 JSON body、統一錯誤處理都在這裡做一次
async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    query?: Record<string, string | undefined>;
    // 伺服器端（getServerSideProps）沒有 document.cookie，要自己把 token 傳進來
    token?: string;
  } = {},
): Promise<T> {
  const { method = "GET", body, query } = options;
  const token = options.token ?? getToken();

  const qs = query
    ? Object.entries(query)
        .filter(([, v]) => v)
        .map(([k, v]) => `${k}=${encodeURIComponent(v!)}`)
        .join("&")
    : "";

  const res = await fetch(`${API_URL}${path}${qs ? `?${qs}` : ""}`, {
    method,
    headers: {
      ...(body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  // 登入過期：清掉 token，帶回登入頁，登入後再回到現在這一頁
  if (res.status === 401 && typeof window !== "undefined" && path !== "/api/auth/login") {
    clearToken();
    const next = window.location.pathname + window.location.search;
    window.location.href = `/Login/Login?next=${encodeURIComponent(next)}`;
  }
  if (!res.ok) {
    throw new Error(data?.message || "發生錯誤，請稍後再試");
  }
  return data;
}

export interface GeocodeResult {
  name: string;
  label: string; // 完整地址，用來分辨同名的地方
  lat: number;
  lng: number;
  type: string;
}

// 後台文章地圖：搜尋地名座標（後端轉送 OpenStreetMap，需要登入）
export const geocode = (q: string) =>
  apiRequest<GeocodeResult[]>("/api/geocode", { query: { q } });

export const getArticles = (params?: { status?: string; tag?: string }) =>
  apiRequest<Article[]>("/api/articles", { query: params });

/** 搜尋結果：文章的基本欄位（沒有內文）＋一段關鍵字附近的摘錄 */
export interface SearchResult
  extends Pick<Article, "_id" | "slug" | "title" | "summary" | "image" | "tags" | "start_date" | "end_date"> {
  snippet: string;
}

export const searchArticles = (q: string) =>
  apiRequest<SearchResult[]>("/api/articles/search", { query: { q } });

export const getArticle = (id: string, token?: string) =>
  apiRequest<Article>(`/api/articles/${id}`, { token });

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

// ───────── 影片：瀏覽器直接傳到 Cloudinary（不經過後端），後端只給簽名 ─────────

export const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // Cloudinary 免費方案單一影片上限 100MB

export interface UploadedVideo {
  url: string; // 轉好的 720p H.264 MP4
  poster: string; // 影片第一格的截圖，當作播放前的封面
  width: number;
  height: number;
}

interface VideoSignature {
  signature: string;
  api_key: string;
  cloud_name: string;
  timestamp: number;
  folder: string;
  eager: string;
  eager_async: boolean;
}

/** 等 Cloudinary 在背景把檔案轉好（網址可以讀到就是好了），最多等 maxMs */
async function waitUntilReady(url: string, maxMs = 5 * 60 * 1000) {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    try {
      const res = await fetch(url, { method: "HEAD", cache: "no-store" });
      if (res.ok) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 3000));
  }
  return false;
}

/**
 * 上傳影片。onProgress 回報「傳到 Cloudinary」的進度（0～1）；
 * 傳完之後 Cloudinary 在背景轉檔，那段時間沒有進度可以回報，進度會停在 1，等轉好才回傳
 */
export async function uploadVideo(
  file: File,
  onProgress?: (ratio: number) => void,
): Promise<UploadedVideo> {
  if (file.size > MAX_VIDEO_SIZE) {
    throw new Error(`影片太大（${Math.round(file.size / 1024 / 1024)}MB），上限是 100MB`);
  }
  const { signature, api_key, cloud_name, ...params } = await apiRequest<VideoSignature>(
    "/api/uploads/video-signature",
    { method: "POST" },
  );

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", api_key);
  form.append("signature", signature);
  // 簽名時用的參數要原封不動送出去，Cloudinary 才驗得過
  Object.entries(params).forEach(([k, v]) => form.append(k, String(v)));

  // 用 XMLHttpRequest 而不是 fetch：fetch 拿不到上傳進度
  const result = await new Promise<any>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${cloud_name}/video/upload`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () => {
      let data: any = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && data?.secure_url) resolve(data);
      else reject(new Error("影片上傳失敗：" + (data?.error?.message ?? `HTTP ${xhr.status}`)));
    };
    xhr.onerror = () => reject(new Error("影片上傳失敗：網路連線中斷"));
    xhr.send(form);
  });

  // eager 的兩個檔案（順序跟後端設定的一樣）：轉好的 720p MP4、封面圖
  const [video, poster] = (result.eager ?? []).map((e: any) => e.secure_url as string);
  if (!video || !poster) throw new Error("影片上傳失敗：Cloudinary 沒有回傳轉檔後的網址");
  // 轉檔在背景進行，等轉好再插進文章，不然讀者（和自己）打開時會是壞掉的影片。
  // 等太久（超過 5 分鐘）就先插進去，Cloudinary 轉好之後自然就能播了
  await Promise.all([waitUntilReady(video), waitUntilReady(poster)]);

  // 影片寬高等比例縮到最長邊 1280（跟轉檔設定一樣），讓文章在影片載入前就先留好空間
  const scale = Math.min(1, 1280 / Math.max(result.width, result.height));
  return {
    url: video,
    poster,
    width: Math.round(result.width * scale),
    height: Math.round(result.height * scale),
  };
}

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

// ---- 後台登入 ----
export const login = (username: string, password: string) =>
  apiRequest<{ token: string; maxAge: number }>("/api/auth/login", {
    method: "POST",
    body: { username, password },
  });

// 確認 token 還有效（伺服器端擋後台頁面時用）
export const checkSession = (token: string) =>
  apiRequest<{ ok: true }>("/api/auth/me", { token })
    .then(() => true)
    .catch(() => false);

// ---- 山行頻道（YouTube） ----
export interface Video {
  _id: string;
  videoId: string;
  title: string;
  order: number;
}

export const youtubeEmbedUrl = (videoId: string) =>
  `https://www.youtube-nocookie.com/embed/${videoId}`;
export const youtubeWatchUrl = (videoId: string) =>
  `https://www.youtube.com/watch?v=${videoId}`;
export const youtubeThumbnail = (videoId: string) =>
  `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;

export const getVideos = () => apiRequest<Video[]>("/api/videos");

export const createVideo = (payload: { url: string; title: string }) =>
  apiRequest<Video>("/api/videos", { method: "POST", body: payload });

export const updateVideoTitle = (id: string, title: string) =>
  apiRequest<Video>(`/api/videos/${id}`, { method: "PATCH", body: { title } });

export const deleteVideo = (id: string) =>
  apiRequest<void>(`/api/videos/${id}`, { method: "DELETE" });

export const reorderVideos = (ids: string[]) =>
  apiRequest<void>("/api/videos/order", { method: "PUT", body: { ids } });

// ---- 首頁釘選文章 ----
export const getPinnedArticles = () => apiRequest<Article[]>("/api/articles/pinned");

// ids 就是完整的釘選清單（含順序），不在裡面的會被取消釘選
export const setPinnedArticles = (ids: string[]) =>
  apiRequest<void>("/api/articles/pinned", { method: "PUT", body: { ids } });
