// 文章地圖的地點資料：存在文章本身（article.places），在後台編輯文章的「文章地圖」區塊設定

export interface MapPlace {
  name: string;
  lat: number;
  lng: number;
  day: number; // 第幾天，決定標記的顏色和路線分段
  // 綁在文章的哪個標題底下：寫標題「開頭的幾個字」就好，不用整句。
  // 用文字比對而不是 heading-7 這種編號，是因為文章中間插入新標題後編號會整個位移
  anchor?: string;
  note?: string;
}

/** 伺服器端比對完標題後，補上實際的標題 id（例如 heading-7），前端直接用 */
export interface ResolvedPlace extends MapPlace {
  headingId: string | null;
}

// 每天一個顏色，跟網站的色系搭：金、森林綠、磚紅、湖藍、深棕、梅紫、橄欖綠、灰藍（超過 8 天就循環）
export const DAY_COLORS = ['#ad864c', '#3f7d6e', '#b0563a', '#3b6e9c', '#6b4f3a', '#8a5a83', '#6f7d2e', '#5b6f86'];
export const dayColor = (day: number) => DAY_COLORS[(day - 1) % DAY_COLORS.length];

// 在 Google Maps 開啟這個點（只是一個網址，不需要 API key、不花錢）
export const googleMapsUrl = (p: MapPlace) =>
  `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;

export function getArticlePlaces(article: { places?: MapPlace[] }): MapPlace[] {
  return article.places ?? [];
}

/**
 * 每天的路線：從前一天的最後一站出發（前一晚住在哪，隔天就從哪出發），依序連到當天的每一站。
 * 回傳每段路線的 [lat, lng] 座標
 */
export function dayRoutes(places: MapPlace[]) {
  const days = Array.from(new Set(places.map((p) => p.day))).sort((a, b) => a - b);
  let prevLast: MapPlace | null = null;
  return days.map((day) => {
    const stops = places.filter((p) => p.day === day);
    const line = [...(prevLast ? [prevLast] : []), ...stops].map((p) => [p.lat, p.lng] as [number, number]);
    prevLast = stops[stops.length - 1] ?? prevLast;
    return { day, line };
  });
}

/** 標題是不是「第幾天」：D3 7/21、Day 4｜10/06、第 2 天… 是的話回傳天數 */
export function dayOfHeading(text: string): number | null {
  const m = text.match(/^\s*(?:d(?:ay)?\s*0*(\d{1,2})(?!\d)|第\s*(\d{1,2})\s*天)/i);
  return m ? Number(m[1] ?? m[2]) : null;
}

/**
 * 每個標題屬於第幾天：「D3」標題底下的小標題也算 D3，
 * 直到遇到同層級（或更大）的其他標題（例如「路況」）為止
 */
export function sectionDays(toc: { id: string; text: string; level: number }[]) {
  const result: Record<string, number> = {};
  let current: { day: number; level: number } | null = null;
  for (const t of toc) {
    const day = dayOfHeading(t.text);
    if (day != null) current = { day, level: t.level };
    else if (current && t.level <= current.level) current = null;
    if (current) result[t.id] = current.day;
  }
  return result;
}
