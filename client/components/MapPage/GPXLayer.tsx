import React, { useEffect } from "react";
import { useMap } from "react-leaflet";
import * as toggeojson from "@tmcw/togeojson";
import L from "leaflet";

export interface SelectedRoute {
  url: string;
  articleId?: string;
  articlePath?: string; // 文章網址（/posts/代稱 或 /ArticleDetail/id）
  title?: string;
}

// GPX 內容是外部檔案，放進 popup 的 HTML 前一律跳脫，避免檔案裡的文字被當成 HTML 執行
function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function textOf(wpt: Element, tag: string) {
  return wpt.getElementsByTagName(tag)[0]?.textContent?.trim() ?? "";
}

// OruxMaps 等 App 在 desc 裡放的是 HTML（分段統計），轉成純文字、保留換行
function descToText(desc: string) {
  return desc
    .replace(/<br\s*\/?>|<\/(p|h\d|div|li)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

// GPX 的時間是 UTC。直接用瀏覽器時區顯示的話，人在國外看（或電腦時區不是台灣）時間就會錯，
// 所以台灣範圍內的航點固定用台灣時間；其他地方（例如歐洲行程）用看的人自己的時區
function isInTaiwan(lat: number, lon: number) {
  return lat >= 21.8 && lat <= 25.4 && lon >= 119.3 && lon <= 122.1;
}

function formatWaypointTime(time: string, lat: number, lon: number) {
  return new Date(time).toLocaleString("zh-TW", {
    hour12: false,
    ...(isInTaiwan(lat, lon) && { timeZone: "Asia/Taipei" }),
  });
}

function waypointPopup(wpt: Element, lat: number, lon: number) {
  const rawName = textOf(wpt, "name");
  const type = textOf(wpt, "type");
  // App 自動編號的航點（例如 0000015）沒有意義，改用類型（起點／終點／照片）當標題
  const isAutoName = /^\d+$/.test(rawName);
  const title = isAutoName || !rawName ? type || "航點" : rawName;

  const time = textOf(wpt, "time");
  const ele = textOf(wpt, "ele");
  const note = textOf(wpt, "cmt") || descToText(textOf(wpt, "desc"));

  const details = [
    time && formatWaypointTime(time, lat, lon),
    ele && `海拔 ${Math.round(parseFloat(ele))} m`,
    !isAutoName && type && type !== title ? type : "",
  ].filter(Boolean);

  return {
    title,
    hasOwnName: Boolean(rawName) && !isAutoName,
    html: `
      <div style="min-width:140px;line-height:1.6">
        <strong style="font-size:14px">${escapeHtml(title)}</strong>
        ${details.map((d) => `<div style="color:#6b7280;font-size:12px">${escapeHtml(d)}</div>`).join("")}
        ${note ? `<div style="margin-top:4px;font-size:12px;white-space:pre-line">${escapeHtml(note)}</div>` : ""}
      </div>`,
  };
}

// 地圖縮放小於這個等級時，航點名稱先藏起來（太小會疊在一起看不清楚）
const WAYPOINT_LABEL_MIN_ZOOM = 12;

// 每天的軌跡顏色：避開綠色系（底圖是綠色地形圖）跟太淡的顏色，天數超過就循環使用
const DAY_COLORS = [
  "#d62728", // 紅
  "#1f5fbf", // 藍
  "#8e24aa", // 紫
  "#ef6c00", // 橘
  "#00838f", // 藍綠
  "#c2185b", // 桃紅
  "#5d4037", // 咖啡
  "#283593", // 靛
];

interface DayTrack {
  label: string;
  color: string;
  segments: L.LatLngTuple[][];
}

// 依「當地日期」分組：台灣範圍用台灣時間，其他地方用看的人的時區（跟航點時間的規則一致）
function dateKeyOf(time: string, lat: number, lon: number) {
  // sv-SE 的日期格式剛好是 YYYY-MM-DD，方便排序
  return new Date(time).toLocaleDateString("sv-SE", {
    ...(isInTaiwan(lat, lon) && { timeZone: "Asia/Taipei" }),
  });
}

// 把 GPX 的軌跡依日期切成每天一組。不管 GPX 是「一天一條軌跡」（BaseCamp 匯出）
// 還是「整趟一條軌跡」（OruxMaps 等 App），都用每個軌跡點的時間來分
function splitTracksByDay(geojson: any): DayTrack[] {
  const groups = new Map<string, L.LatLngTuple[][]>();

  geojson.features.forEach((feature: any, featureIndex: number) => {
    const geometry = feature.geometry;
    const times = feature.properties?.coordinateProperties?.times;
    let lines: number[][][];
    let linesTimes: (string[] | undefined)[];

    if (geometry?.type === "LineString") {
      lines = [geometry.coordinates];
      linesTimes = [Array.isArray(times) ? times : undefined];
    } else if (geometry?.type === "MultiLineString") {
      lines = geometry.coordinates;
      linesTimes = lines.map((_, i) => (Array.isArray(times?.[i]) ? times[i] : undefined));
    } else {
      return;
    }

    // 沒有時間的軌跡（例如手畫的「取水路徑」）用軌跡名稱自成一組
    const fallbackKey = `~${feature.properties?.name || `路線 ${featureIndex + 1}`}`;

    lines.forEach((coords, lineIndex) => {
      const lineTimes = linesTimes[lineIndex];
      let currentKey: string | null = null;
      let current: L.LatLngTuple[] = [];

      coords.forEach(([lon, lat], pointIndex) => {
        const time = lineTimes?.[pointIndex];
        const key = time ? dateKeyOf(time, lat, lon) : fallbackKey;
        if (key !== currentKey) {
          // 換日時把上一個點也放進新的一段，兩天的線才會接在一起、不會斷開
          const previous = current[current.length - 1];
          current = previous ? [previous] : [];
          currentKey = key;
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key)!.push(current);
        }
        current.push([lat, lon]);
      });
    });
  });

  // 日期由早到晚排，沒有時間的軌跡排最後
  const keys = Array.from(groups.keys()).sort((a, b) => {
    const undatedA = a.startsWith("~");
    const undatedB = b.startsWith("~");
    if (undatedA !== undatedB) return undatedA ? 1 : -1;
    return a.localeCompare(b);
  });

  // Day N 依「距離第一天幾天」計算：中間有一天沒有軌跡（例如休息日），後面的編號也不會跑掉
  const firstDate = keys.find((key) => !key.startsWith("~"));
  const DAY_MS = 24 * 60 * 60 * 1000;

  return keys.map((key, index) => {
    let label: string;
    if (key.startsWith("~")) {
      label = key.slice(1);
    } else {
      const dayNumber = Math.round((Date.parse(key) - Date.parse(firstDate!)) / DAY_MS) + 1;
      const [, month, date] = key.split("-");
      label = `Day ${dayNumber}・${Number(month)}/${Number(date)}`;
    }
    return { label, color: DAY_COLORS[index % DAY_COLORS.length], segments: groups.get(key)! };
  });
}

// 右下角的圖例：每天一個顏色，點一下地圖就移到那一天的路線
function createDayLegend(dayTracks: DayTrack[], dayLayers: L.Polyline[]) {
  const Legend = L.Control.extend({
    onAdd() {
      const container = L.DomUtil.create("div", "leaflet-bar");
      container.style.cssText =
        "background:#fff;padding:8px 10px;font-size:12px;line-height:1.9;max-height:40vh;overflow-y:auto";
      L.DomEvent.disableClickPropagation(container);
      L.DomEvent.disableScrollPropagation(container);

      dayTracks.forEach((track, index) => {
        const item = L.DomUtil.create("div", "", container);
        item.style.cssText = "display:flex;align-items:center;gap:6px;cursor:pointer;white-space:nowrap";
        item.title = "移到這一天的路線";
        item.innerHTML = `<span style="display:inline-block;width:18px;height:4px;border-radius:2px;background:${track.color}"></span>${escapeHtml(track.label)}`;
        L.DomEvent.on(item, "click", () => {
          const layer = dayLayers[index];
          layer.bringToFront();
          (layer as any)._map?.fitBounds(layer.getBounds(), { padding: [30, 30] });
        });
      });
      return container;
    },
  });
  return new Legend({ position: "bottomright" });
}

const GPXLayer = ({ selectedRoute }: { selectedRoute: SelectedRoute | null }) => {
  const map = useMap();

  useEffect(() => {
    // 這次載入畫上去的東西都記在這裡，切換路線或離開頁面時由 cleanup 統一移除
    const layers: L.Layer[] = [];
    let legend: L.Control | null = null;
    let cancelled = false;

    // 航點名稱常駐顯示在地圖上，但縮得太小時字會疊成一團，所以小於 WAYPOINT_LABEL_MIN_ZOOM 就先藏起來
    const updateLabelVisibility = () =>
      map
        .getContainer()
        .classList.toggle("hide-wpt-labels", map.getZoom() < WAYPOINT_LABEL_MIN_ZOOM);
    map.on("zoomend", updateLabelVisibility);

    const loadGPX = async () => {
      if (!selectedRoute?.url) return;

      try {
        // 載入 GPX 文件內容
        const response = await fetch(selectedRoute.url);
        const gpxText = await response.text();
        // 等檔案下載的期間已經切換路線（或 React 開發模式重跑了 effect），這次的結果就不要畫，
        // 不然兩次載入都會畫上去，軌跡、航點、圖例全部重複
        if (cancelled) return;
        const parser = new DOMParser();
        const gpxXML = parser.parseFromString(gpxText, "application/xml");

        // 將 GPX XML 轉換為 GeoJSON
        const geojson = toggeojson.gpx(gpxXML);

        const articleLink =
          selectedRoute.articlePath && selectedRoute.title
            ? `<a href="${escapeHtml(selectedRoute.articlePath)}" style="color:#b04c1e;font-weight:600;">${escapeHtml(selectedRoute.title)}</a>`
            : "";

        // 每天一種顏色；smoothFactor 加大可以簡化畫線時的座標點數量，軌跡點很多的 GPX 會明顯畫得比較快
        const dayTracks = splitTracksByDay(geojson);
        const dayLayers = dayTracks.map((track) =>
          L.polyline(track.segments, { weight: 4, color: track.color, smoothFactor: 3 })
            .bindTooltip(escapeHtml(track.label), { sticky: true })
            .bindPopup(
              `<div style="line-height:1.6"><strong style="color:${track.color}">${escapeHtml(track.label)}</strong>${
                articleLink ? `<br>${articleLink}` : ""
              }</div>`,
            )
            .addTo(map),
        );
        layers.push(...dayLayers);

        if (dayLayers.length > 0) {
          map.fitBounds(L.featureGroup(dayLayers).getBounds());
        }
        // 只有一天就不用圖例
        if (dayTracks.length > 1) {
          legend = createDayLegend(dayTracks, dayLayers).addTo(map);
        }

        // 擷取和顯示 GPX 中的 waypoints
        const waypoints = gpxXML.getElementsByTagName("wpt");
        Array.from(waypoints).forEach((wpt) => {
          const lat = parseFloat(wpt.getAttribute("lat") || "0");
          const lon = parseFloat(wpt.getAttribute("lon") || "0");
          const { title, html, hasOwnName } = waypointPopup(wpt, lat, lon);

          // 用 circleMarker 取代預設圖示的 marker：不用載入圖示圖片，航點多的時候明顯輕量很多
          const marker = L.circleMarker([lat, lon], {
            radius: 6,
            color: "#374151",
            fillColor: "#fff",
            fillOpacity: 1,
            weight: 2,
          })
            .addTo(map)
            // 滑鼠移上去（手機是點一下）顯示完整資訊：時間、海拔、附註
            .bindPopup(html, { closeButton: false, autoPan: false, offset: [0, -4] })
            .on("mouseover", () => marker.openPopup())
            .on("mouseout", () => marker.closePopup());

          // 有自己取名字的航點，名稱直接常駐顯示在地圖上；App 自動編號的（起點／終點）不顯示，避免太亂
          if (hasOwnName) {
            marker.bindTooltip(escapeHtml(title), {
              permanent: true,
              direction: "right",
              offset: [6, 0],
              className: "wpt-label",
            });
          }
          layers.push(marker);
        });
      } catch (error) {
        console.error("Error loading GPX file:", error);
      }
    };

    loadGPX().then(updateLabelVisibility);

    return () => {
      cancelled = true;
      layers.forEach((layer) => map.removeLayer(layer));
      legend?.remove();
      map.off("zoomend", updateLabelVisibility);
    };
  }, [selectedRoute, map]);

  return null;
};

export default GPXLayer;
