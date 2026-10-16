import React, { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import MapSidebar from "../../components/MapPage/MapSideBar";
import { getArticles, Article } from "../../lib/api";
import { SelectedRoute } from "../../components/MapPage/GPXLayer";

const Map = dynamic(() => import("../../components/MapPage/Map"), {
  loading: () => <p>A map is loading</p>,
  ssr: false,
});

export default function MapPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<SelectedRoute | null>(null);
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);

  useEffect(() => {
    getArticles({ status: "published" })
      .then((all) => all.filter((a) => a.gpx_file))
      .then(setArticles)
      .catch(() => {});
  }, []);

  const groups = useMemo(() => {
    const map: Record<string, Article[]> = {};
    articles.forEach((article) => {
      const tags = article.tags.length ? article.tags : ["其他"];
      tags.forEach((tag) => {
        if (!map[tag]) map[tag] = [];
        map[tag].push(article);
      });
    });
    return map;
  }, [articles]);

  const handleSelectRoute = (article: Article) => {
    setSelectedRoute({
      url: article.gpx_file!,
      articleId: article._id,
      title: article.title,
    });
  };

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 768) {
        setIsSidebarVisible(false);
      } else {
        setIsSidebarVisible(true);
      }
    };

    window.addEventListener("resize", handleResize);

    // Initialize the state based on the initial window size
    handleResize();

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <div className="md:mx-20 mx-10">
      <div className="justify-center mt-4 mb-3 items-center">
        <p className="text-center text-xl m-2 border-b p-2 border-gray-900/10">
          山行地圖
        </p>
      </div>
      <div className="relative mb-2 rounded-lg flex flex-col md:flex-row">
        <nav className="bg-white border-gray-200 w-full mx-auto md:hidden">
          <div className="flex justify-end p-3">
            <button
              className="inline-flex items-center p-2 w-10 h-10 justify-center text-sm text-gray-500 rounded-lg hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-200"
              onClick={() => setIsSidebarVisible(!isSidebarVisible)}
            >
              <span className="sr-only">Toggle sidebar</span>
              <svg
                className="w-5 h-5"
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 17 14"
              >
                <path
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M1 1h15M1 7h15M1 13h15"
                />
              </svg>
            </button>
          </div>
        </nav>
        <div
          className={` top-0 left-0 w-full md:w-64 my-2 rounded-md transition-transform duration-300 ease-in-out ${
            isSidebarVisible ? "translate-y-0" : "-translate-y-full"
          } md:translate-y-0 md:max-h-full overflow-y-scroll md:overflow-y-auto`}
        >
          {isSidebarVisible && (
            <MapSidebar
              groups={groups}
              selectedId={selectedRoute?.articleId}
              onSelectRoute={handleSelectRoute}
            />
          )}
        </div>
        <div className={`flex-1 mt-2`}>
          <Map selectedRoute={selectedRoute} />
        </div>
      </div>
    </div>
  );
}
