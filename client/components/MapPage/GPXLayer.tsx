import React, { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import * as toggeojson from "@tmcw/togeojson";
import L from "leaflet";

export interface SelectedRoute {
  url: string;
  articleId?: string;
  title?: string;
}

const GPXLayer = ({ selectedRoute }: { selectedRoute: SelectedRoute | null }) => {
  const map = useMap();
  const layersRef = useRef<L.Layer[]>([]);

  useEffect(() => {
    const loadGPX = async () => {
      // 清除上一條路線留下的軌跡線跟航點 marker，避免切換路線時越疊越多
      layersRef.current.forEach((layer) => map.removeLayer(layer));
      layersRef.current = [];

      if (!selectedRoute?.url) return;

      try {
        // 載入 GPX 文件內容
        const response = await fetch(selectedRoute.url);
        const gpxText = await response.text();
        const parser = new DOMParser();
        const gpxXML = parser.parseFromString(gpxText, "application/xml");

        // 將 GPX XML 轉換為 GeoJSON
        const geojson = toggeojson.gpx(gpxXML);

        // 創建 GeoJSON 層並添加到地圖
        // smoothFactor 加大可以簡化畫線時的座標點數量，軌跡點很多的 GPX 會明顯畫得比較快
        // smoothFactor 是 Polyline 專屬選項，型別定義裡的 PathOptions 沒列出來，但 Leaflet 執行時完全支援
        const geoJSONLayer = L.geoJSON(geojson, {
          style: { weight: 3, color: "#b04c1e", smoothFactor: 3 } as L.PathOptions,
        }).addTo(map);
        layersRef.current.push(geoJSONLayer);
        map.fitBounds(geoJSONLayer.getBounds());

        if (selectedRoute.articleId && selectedRoute.title) {
          geoJSONLayer.bindPopup(
            `<a href="/ArticleDetail/${selectedRoute.articleId}" style="color:#b04c1e;font-weight:600;">${selectedRoute.title}</a>`,
          );
        }

        // 擷取和顯示 GPX 中的 waypoints
        const waypoints = gpxXML.getElementsByTagName("wpt");
        Array.from(waypoints).forEach((wpt) => {
          const lat = parseFloat(wpt.getAttribute("lat") || "0");
          const lon = parseFloat(wpt.getAttribute("lon") || "0");
          const time = wpt.getElementsByTagName("cmt")[0]?.textContent;
          const name = wpt.getElementsByTagName("name")[0]?.textContent;
          const desc = wpt.getElementsByTagName("desc")[0]?.textContent;

          // 用 circleMarker 取代預設圖示的 marker：不用載入圖示圖片，航點多的時候明顯輕量很多
          const marker = L.circleMarker([lat, lon], {
            radius: 5,
            color: "#b04c1e",
            fillColor: "#fff",
            fillOpacity: 1,
            weight: 2,
          })
            .addTo(map)
            .bindPopup(`
              <strong>Time:</strong> ${time || ""}<br>
              <strong>Name:</strong> ${name || ""}<br>
              <strong>Desc:</strong> ${desc || ""}
            `);
          layersRef.current.push(marker);
        });
      } catch (error) {
        console.error("Error loading GPX file:", error);
      }
    };

    loadGPX();
  }, [selectedRoute, map]);

  return null;
};

export default GPXLayer;
