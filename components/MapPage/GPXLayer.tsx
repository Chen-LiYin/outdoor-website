import React, { useEffect } from "react";
import { useMap } from "react-leaflet";
import * as toggeojson from "@tmcw/togeojson";
import L from "leaflet";

const GPXLayer = ({ selectedRoute }) => {
  const map = useMap();

  useEffect(() => {
    const loadGPX = async () => {
      if (!selectedRoute) return;

      try {
        // 載入 GPX 文件內容
        const response = await fetch(selectedRoute);
        const gpxText = await response.text();
        const parser = new DOMParser();
        const gpxXML = parser.parseFromString(gpxText, "application/xml");

        // 將 GPX XML 轉換為 GeoJSON
        const geojson = toggeojson.gpx(gpxXML);

        // 清除之前的圖層
        map.eachLayer((layer) => {
          if (layer instanceof L.GeoJSON) {
            map.removeLayer(layer);
          }
        });

        // 創建 GeoJSON 層並添加到地圖
        const geoJSONLayer = L.geoJSON(geojson).addTo(map);
        map.fitBounds(geoJSONLayer.getBounds());

        // 擷取和顯示 GPX 中的 waypoints
        const waypoints = gpxXML.getElementsByTagName("wpt");
        Array.from(waypoints).forEach((wpt) => {
          const lat = parseFloat(wpt.getAttribute("lat") || "0");
          const lon = parseFloat(wpt.getAttribute("lon") || "0");
          const time = wpt.getElementsByTagName("time")[0]?.textContent;
          const name = wpt.getElementsByTagName("name")[0]?.textContent;
          const desc = wpt.getElementsByTagName("desc")[0]?.textContent;

          // 在地圖上添加標記
          L.marker([lat, lon]).addTo(map).bindPopup(`
              <strong>Time:</strong> ${time || ""}<br>
              <strong>Name:</strong> ${name || ""}<br>
              <strong>Desc:</strong> ${desc || ""}
            `);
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
