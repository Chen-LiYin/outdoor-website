import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';
import type { Map as LeafletMap, Marker, Polyline } from 'leaflet';
import { ResolvedPlace, dayColor, dayRoutes } from '../../lib/articlePlaces';
import { loadGpx } from '../../lib/gpx';

// 地圖目前要「對焦」在哪裡：全部、某一天、某個標題底下的地點、單一地點
export type MapFocus =
  | { type: 'all' }
  | { type: 'day'; day: number }
  | { type: 'heading'; headingId: string }
  | { type: 'place'; index: number };

export function focusedIndexes(places: ResolvedPlace[], focus: MapFocus): number[] {
  const all = places.map((_, i) => i);
  switch (focus.type) {
    case 'all':
      return all;
    case 'day':
      return all.filter((i) => places[i].day === focus.day);
    case 'heading':
      return all.filter((i) => places[i].headingId === focus.headingId);
    case 'place':
      return [focus.index];
  }
}

interface Props {
  places: ResolvedPlace[];
  focus: MapFocus;
  // false：只能看、不能拖（手機文章裡的總覽小地圖，避免手指滑過地圖時頁面捲不動）
  interactive?: boolean;
  onPlaceClick?: (index: number) => void;
  className?: string;
  // 文章有附 GPX 的話，畫真實的走路軌跡（取代地點之間的虛線）
  gpxUrl?: string | null;
}

// 底圖：OpenStreetMap 官方圖磚（免費、不用 key，只要標示出處；流量很大的網站才需要改用付費服務）。
// 之後要換成 Mapy.com 的戶外底圖（等高線、步道更清楚），只要改這裡的網址（Mapy 需要申請 API key）
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

const LABEL_MIN_ZOOM = 9;

const escapeHtml = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function markerHtml(n: number, color: string) {
  return `<span class="trip-pin" style="--pin:${color}">${n}</span>`;
}

export default function TripMapCanvas({
  places,
  focus,
  interactive = true,
  onPlaceClick,
  className = '',
  gpxUrl,
}: Props) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  // isTrack：GPX 軌跡（對焦某一天時，整條軌跡都要在畫面裡）；否則是地點之間的虛線
  const linesRef = useRef<{ day: number | null; line: Polyline; isTrack?: boolean }[]>([]);
  const clickRef = useRef(onPlaceClick);
  clickRef.current = onPlaceClick;
  const focusRef = useRef(focus);
  focusRef.current = focus;

  // 建立地圖（只做一次）。Leaflet 只能在瀏覽器跑，所以在這裡才載入
  useEffect(() => {
    let cancelled = false;
    let ro: ResizeObserver | null = null;
    import('leaflet').then((mod) => {
      const L = (mod as any).default ?? mod;
      if (cancelled || !elRef.current || mapRef.current) return;
      const map = L.map(elRef.current, {
        zoomControl: interactive,
        dragging: interactive,
        touchZoom: interactive,
        doubleClickZoom: interactive,
        scrollWheelZoom: false, // 滾輪是用來捲文章的，不要拿去縮放地圖
        boxZoom: false,
        keyboard: interactive,
        zoomSnap: 0.25,
      });
      L.tileLayer(TILE_URL, {
        attribution: TILE_ATTRIBUTION,
        maxZoom: 19,
        className: 'trip-tiles',
      }).addTo(map);

      // 有 GPX 就等軌跡載入後再畫線，不畫地點之間的虛線
      linesRef.current = gpxUrl
        ? []
        : dayRoutes(places).map(({ day, line }) => ({
            day,
            line: L.polyline(line, {
              color: dayColor(day),
              weight: 3,
              opacity: 0.85,
              dashArray: '6 7',
              lineCap: 'round',
              interactive: false,
            }).addTo(map),
          }));

      markersRef.current = places.map((p, i) => {
        const m = L.marker([p.lat, p.lng], {
          icon: L.divIcon({
            html: markerHtml(i + 1, dayColor(p.day)),
            className: 'trip-pin-wrap',
            iconSize: [26, 26],
            iconAnchor: [13, 13],
          }),
          keyboard: false,
          riseOnHover: true,
        }).addTo(map);
        if (interactive) {
          // 地點名稱常駐顯示在圖釘旁邊，不用滑過去或點一下才看得到
          m.bindTooltip(escapeHtml(p.name), {
            permanent: true,
            direction: 'right',
            offset: [12, 0],
            className: 'trip-label',
          });
          m.on('click', () => clickRef.current?.(i));
        }
        return m;
      });

      mapRef.current = map;
      map.on('zoomend', updateLabels);
      applyFocus(L, false);

      // 容器大小改變（例如手機打開全螢幕地圖、視窗縮放）時，地圖要重新量尺寸，不然會出現灰色空白
      ro = new ResizeObserver(() => {
        map.invalidateSize();
        applyFocus(L, false);
      });
      ro.observe(elRef.current);

      if (gpxUrl) {
        loadGpx(gpxUrl)
          .then((gpx) => {
            if (cancelled || mapRef.current !== map) return;
            const style = { weight: 3.5, opacity: 0.9, smoothFactor: 2, lineJoin: 'round', interactive: false };
            linesRef.current = [
              ...gpx.tracks.map((t) => ({
                day: t.day,
                isTrack: true,
                line: L.polyline(t.segments, { ...style, color: dayColor(t.day) }).addTo(map),
              })),
              ...gpx.undated.map((seg) => ({
                day: null,
                isTrack: true,
                line: L.polyline(seg, { ...style, color: '#6b7280', dashArray: '4 6' }).addTo(map),
              })),
            ];
            // 軌跡在最底下，圖釘蓋在上面
            linesRef.current.forEach(({ line }) => line.bringToBack());
            applyFocus(L, false);
          })
          .catch((err) => console.error(err));
      }
    });
    return () => {
      cancelled = true;
      ro?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 對焦改變時：移動地圖、把對焦的地點和路線標亮，其他的變淡
  function applyFocus(L: any, animate: boolean) {
    const map = mapRef.current;
    if (!map || (!places.length && !linesRef.current.length)) return;
    const f = focusRef.current;
    const idx = focusedIndexes(places, f);
    const active = new Set(idx);
    const activeDays = new Set<number | null>(idx.map((i) => places[i].day));
    if (f.type === 'day') activeDays.add(f.day);

    markersRef.current.forEach((m, i) => {
      const el = m.getElement();
      el?.classList.toggle('is-active', f.type !== 'all' && active.has(i));
      el?.classList.toggle('is-dim', f.type !== 'all' && !active.has(i));
      m.setZIndexOffset(active.has(i) ? 1000 : 0);
    });
    linesRef.current.forEach(({ day, line }) => {
      const on = f.type === 'all' || activeDays.has(day);
      line.setStyle({ opacity: on ? 0.9 : 0.2, weight: on && f.type !== 'all' ? 4 : 3 });
    });

    updateLabels();

    const pts = idx.map((i) => [places[i].lat, places[i].lng] as [number, number]);
    // 看全部或某一天時，GPX 軌跡也要整條放進畫面（單一地點就只看那個點）
    if (f.type !== 'place') {
      linesRef.current.forEach(({ day, line, isTrack }) => {
        if (!isTrack || !(f.type === 'all' || activeDays.has(day))) return;
        const b = line.getBounds();
        if (b.isValid()) pts.push([b.getSouth(), b.getWest()], [b.getNorth(), b.getEast()]);
      });
    }
    if (pts.length === 1) {
      // 地圖剛建立、還沒設定過畫面時沒有縮放等級（getZoom 會是 undefined），直接跳過去，不要用飛的
      const loaded = (map as any)._loaded;
      const zoom = Math.max(loaded ? map.getZoom() : 0, 11);
      if (loaded && animate) map.flyTo(pts[0], zoom, { duration: 0.8 });
      else map.setView(pts[0], zoom);
    } else if (pts.length > 1) {
      const bounds = L.latLngBounds(pts);
      if (animate) map.flyToBounds(bounds, { padding: [36, 36], duration: 0.8, maxZoom: 12 });
      else map.fitBounds(bounds, { padding: [24, 24], maxZoom: 12 });
    }
  }

  // 地點名稱怎麼顯示：
  // - 看「完整行程」：地圖縮得很小，名稱會疊成一團，要放大到 LABEL_MIN_ZOOM 以上才顯示
  // - 對焦某一天／某個地點：對焦的名稱正常顯示；其他天的名稱放大後才出現，而且變淡，不搶焦點
  function updateLabels() {
    const map = mapRef.current;
    if (!map) return;
    const f = focusRef.current;
    const active = new Set(focusedIndexes(places, f));
    const zoomedIn = map.getZoom() >= LABEL_MIN_ZOOM;
    markersRef.current.forEach((m, i) => {
      const isActive = f.type === 'all' || active.has(i);
      const show = f.type === 'all' ? zoomedIn : isActive || zoomedIn;
      const el = m.getTooltip()?.getElement();
      el?.classList.toggle('is-hidden', !show);
      el?.classList.toggle('is-dim', show && !isActive);
    });
  }

  const focusKey = JSON.stringify(focus);
  useEffect(() => {
    if (!mapRef.current) return;
    import('leaflet').then((mod) => applyFocus((mod as any).default ?? mod, true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  // isolation：Leaflet 內部的 z-index（圖層 400、控制項 1000）只在地圖裡比較，不會蓋過置頂的導覽列
  return <div ref={elRef} className={`trip-map ${className}`} style={{ isolation: 'isolate' }} />;
}
