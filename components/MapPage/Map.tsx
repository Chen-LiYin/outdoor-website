import react, { useEffect } from "react";
import {
  MapContainer,
  Marker,
  TileLayer,
  Popup,
  Tooltip,
  LayersControl,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-defaulticon-compatibility";
import "leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css";
import * as toggeojson from "@tmcw/togeojson";

const { BaseLayer } = LayersControl;

const GPXLayer = ({ gpxUrl }) => {
  const map = useMap();

  useEffect(() => {
    const loadGPX = async () => {
      const response = await fetch(gpxUrl);
      const gpxText = await response.text();
      const parser = new DOMParser();
      const gpxXML = parser.parseFromString(gpxText, "application/xml");

      // 將 GPX XML 轉換為 GeoJSON
      const geojson = toggeojson.gpx(gpxXML);

      // 創建 GeoJSON 層並添加到地圖
      L.geoJSON(geojson).addTo(map);
    };

    if (gpxUrl) {
      loadGPX();
    }
  }, [gpxUrl, map]);

  return null;
};

export default function MyMap({ selectedRoute }) {
  const apiKey = process.env.NEXT_PUBLIC_MAPBOX_API_KEY;

  return (
    <div style={{ height: "100vh", width: "100%" }}>
      <MapContainer
        center={[23.973875, 120.982024]}
        zoom={8}
        scrollWheelZoom={true}
        touchZoom={true}
        style={{ height: "100%", width: "100%" }}
      >
        <LayersControl position="topright">
          <BaseLayer name="OpenStreetMap.Mapnik">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          </BaseLayer>
          <BaseLayer checked name="Thunderforest Landscape">
            <TileLayer
              attribution='&copy; <a href="http://www.thunderforest.com/">Thunderforest</a>, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url={`https://{s}.tile.thunderforest.com/landscape/{z}/{x}/{y}.png?apikey=${apiKey}`}
              maxZoom={22}
            />
          </BaseLayer>
        </LayersControl>
        <TileLayer
          attribution='&copy; <a href="http://www.thunderforest.com/">Thunderforest</a>, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url={`https://{s}.tile.thunderforest.com/landscape/{z}/{x}/{y}.png?apikey=${apiKey}`}
          maxZoom={22}
        />
        {/* 添加 GPXLayer 組件並傳入 gpxUrl */}
        <GPXLayer gpxUrl={selectedRoute} />
      </MapContainer>
    </div>
  );
}
