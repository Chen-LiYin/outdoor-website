// 登入後拿到的 token 存在 cookie：
// 瀏覽器端的 API 請求從這裡讀出來帶上；Next.js 伺服器端（getServerSideProps）也讀得到，
// 所以後台頁面在伺服器端就能先擋掉沒登入的人
export const TOKEN_COOKIE = "admin_token";

export function getToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${TOKEN_COOKIE}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function setToken(token: string, maxAgeSeconds: number) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${TOKEN_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secure}`;
}

export function clearToken() {
  document.cookie = `${TOKEN_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

// 登入後要跳回去的頁面：只接受站內路徑，避免被拿來導到別的網站
export function safeNextPath(next: unknown, fallback = "/Dashboard/Dashboard?tab=文章管理") {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//")
    ? next
    : fallback;
}
