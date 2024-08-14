import React, { useEffect } from "react";
import VedioCard from "../../components/VedioPage/VedioCard";
import AblumData from "../../public/data/AlbumData";

export default function PhotoPage() {
  const [albumData, setAlbumData] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  useEffect(() => {
    // Handle client-side logic

    setAlbumData(AblumData);
    setLoading(false);
  }, []);

  useEffect(() => {
    const script = document.createElement("script");
    script.src =
      "https://cdn.jsdelivr.net/npm/publicalbum@latest/embed-ui.min.js";
    script.async = true;
    script.onload = () => {
      console.log("publicalbum script loaded");
    };
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, [albumData]);

  // Render placeholder content while data is loading
  if (loading) {
    return <p>Loading...</p>;
  }

  return (
    <div className="flex items-center justify-center">
      <div className=" flex-col">
        <div className="justify-center mt-4 mb-3 items-center">
          <p className="text-center text-xl m-2 border-b p-2 border-gray-900/10">
            山行相簿
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-2 grid-cols-1">
          {albumData.map((album, index) => (
            <div key={index} className="m-4 p-4 border rounded shadow">
              <h3 className="text-lg font-bold mb-2">{album.title}</h3>
              <div
                className="pa-gallery-player-widget"
                style={{ width: "100%", height: "480px" }}
                data-title={album.title}
                data-description={album.description}
                data-delay="3"
              >
                {album.objects.map((obj, idx) => (
                  <object data={obj} key={idx}></object>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
