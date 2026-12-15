// 讀取文章附的 GPX：把軌跡依「日期」切成每天一段，航點也算出是第幾天。
// 只在瀏覽器跑（用 DOMParser）；同一個檔案只下載、解析一次，地圖、天數按鈕、後台都共用

export type LatLng = [number, number];

export interface GpxDayTrack {
  day: number;
  date: string; // YYYY-MM-DD（當地日期）
  segments: LatLng[][];
}

export interface GpxWaypoint {
  name: string;
  lat: number;
  lng: number;
  ele: number | null;
  time: string | null;
  day: number | null; // 沒有時間的航點不知道是哪一天
}

export interface ParsedGpx {
  tracks: GpxDayTrack[];
  undated: LatLng[][]; // 沒有時間的軌跡（例如手畫的路線），不屬於任何一天
  waypoints: GpxWaypoint[];
}

// GPX 的時間是 UTC。台灣範圍內固定用台灣時間切日期；其他地方用看的人自己的時區
export function isInTaiwan(lat: number, lon: number) {
  return lat >= 21.8 && lat <= 25.4 && lon >= 119.3 && lon <= 122.1;
}

function dateKey(time: string, lat: number, lon: number) {
  // sv-SE 的日期格式剛好是 YYYY-MM-DD
  return new Date(time).toLocaleDateString('sv-SE', {
    ...(isInTaiwan(lat, lon) && { timeZone: 'Asia/Taipei' }),
  });
}

/** 航點時間顯示成「7/22 09:53」 */
export function formatGpxTime(time: string, lat: number, lon: number) {
  return new Date(time).toLocaleString('zh-TW', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    ...(isInTaiwan(lat, lon) && { timeZone: 'Asia/Taipei' }),
  });
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function parseGpx(text: string): ParsedGpx {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  const child = (el: Element, tag: string) => el.getElementsByTagName(tag)[0]?.textContent?.trim() || '';

  const byDate = new Map<string, LatLng[][]>();
  const undated: LatLng[][] = [];

  // 不管是「一天一條軌跡」還是「整趟一條軌跡」，都用每個點的時間來分天
  Array.from(doc.getElementsByTagName('trkseg')).forEach((seg) => {
    let currentKey: string | null = null;
    let current: LatLng[] = [];
    Array.from(seg.getElementsByTagName('trkpt')).forEach((pt) => {
      const lat = parseFloat(pt.getAttribute('lat') || '');
      const lon = parseFloat(pt.getAttribute('lon') || '');
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
      const time = child(pt, 'time');
      const key = time ? dateKey(time, lat, lon) : '~';
      if (key !== currentKey) {
        // 換日時把上一個點也放進新的一段，兩天的線才會接起來
        const prev = current[current.length - 1];
        current = prev ? [prev] : [];
        currentKey = key;
        if (key === '~') undated.push(current);
        else {
          if (!byDate.has(key)) byDate.set(key, []);
          byDate.get(key)!.push(current);
        }
      }
      current.push([lat, lon]);
    });
  });

  const dates = Array.from(byDate.keys()).sort();
  const first = dates[0];
  // Day N 依「距離第一天幾天」計算：中間有休息日沒軌跡，後面的編號也不會跑掉
  const dayOf = (date: string) => Math.round((Date.parse(date) - Date.parse(first)) / DAY_MS) + 1;

  const waypoints: GpxWaypoint[] = Array.from(doc.getElementsByTagName('wpt'))
    .map((w) => {
      const lat = parseFloat(w.getAttribute('lat') || '');
      const lng = parseFloat(w.getAttribute('lon') || '');
      const time = child(w, 'time') || null;
      const ele = parseFloat(child(w, 'ele'));
      return {
        name: child(w, 'name') || child(w, 'type') || '航點',
        lat,
        lng,
        ele: Number.isFinite(ele) ? ele : null,
        time,
        day: time && first ? dayOf(dateKey(time, lat, lng)) : null,
      };
    })
    .filter((w) => Number.isFinite(w.lat) && Number.isFinite(w.lng))
    .sort((a, b) => (a.time ?? '~').localeCompare(b.time ?? '~'));

  return {
    tracks: dates.map((date) => ({ day: dayOf(date), date, segments: byDate.get(date)! })),
    undated: undated.filter((s) => s.length > 1),
    waypoints,
  };
}

const cache = new Map<string, Promise<ParsedGpx>>();

/** 下載並解析 GPX（同一個網址只做一次） */
export function loadGpx(url: string): Promise<ParsedGpx> {
  if (!cache.has(url)) {
    const p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`GPX 下載失敗（${r.status}）`);
        return r.text();
      })
      .then(parseGpx);
    p.catch(() => cache.delete(url)); // 失敗的話下次再試
    cache.set(url, p);
  }
  return cache.get(url)!;
}
