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
import "leaflet/dist/leaflet.css";
import "leaflet-defaulticon-compatibility";
import "leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css";
import GPXLayer from "./GPXLayer";

const { BaseLayer } = LayersControl;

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
              url={`https://{s}.tile.thunderforest.com/landscape/{z}/{x}/{y}.png?apikey=3fcca1b28a2545fcabefab00588f6800`}
              maxZoom={22}
            />
          </BaseLayer>
          <BaseLayer checked name="Thunderforest outdoors">
            <TileLayer
              attribution='&copy; <a href="http://www.thunderforest.com/">Thunderforest</a>, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url={`https://{s}.tile.thunderforest.com/outdoors/{z}/{x}/{y}.png?apikey=3fcca1b28a2545fcabefab00588f6800`}
              maxZoom={22}
            />
          </BaseLayer>
          <BaseLayer name="2003-臺灣經建3版地形圖">
            <TileLayer
              attribution='&copy; <a href="https://gis.sinica.edu.tw/">中央研究院</a>'
              url="https://gis.sinica.edu.tw/tileserver/file-exists.php?img=TM50K_2003-png-{z}-{x}-{y}"
            />
          </BaseLayer>
          <BaseLayer name="1924-日治五萬分一地形圖">
            <TileLayer
              attribution='&copy; <a href="https://gis.sinica.edu.tw/">中央研究院</a>'
              url="https://gis.sinica.edu.tw/tileserver/file-exists.php?img=JM50K_1924-jpg-{z}-{x}-{y}"
            />
          </BaseLayer>
          <BaseLayer name="1916-日治蕃地地形圖">
            <TileLayer
              attribution='&copy; <a href="https://gis.sinica.edu.tw/">中央研究院</a>'
              url="https://gis.sinica.edu.tw/tileserver/file-exists.php?img=JM50K_1916-jpg-{z}-{x}-{y}"
            />
          </BaseLayer>
        </LayersControl>
        <TileLayer
          attribution='&copy; <a href="http://www.thunderforest.com/">Thunderforest</a>, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url={`https://{s}.tile.thunderforest.com/landscape/{z}/{x}/{y}.png?apikey=${apiKey}`}
          maxZoom={22}
        />
        {/* 添加 GPXLayer 組件並傳入 selectedRoute */}
        <GPXLayer selectedRoute={selectedRoute} />
      </MapContainer>
    </div>
  );
}
