import React from "react";
import { useRouter } from "next/router";
import { FaHome } from "react-icons/fa";
import { MdArticle } from "react-icons/md";
import { RxVideo } from "react-icons/rx";
import { FaQuestionCircle, FaTags, FaInstagram, FaSignOutAlt, FaThumbtack } from "react-icons/fa";
import { clearToken } from "../../lib/authToken";

export default function Sidebar() {
  const router = useRouter();
  const activeTab = router.query.tab;

  return (
    <div>
      <aside
        id="sidebar-multi-level-sidebar"
        className="fixed top-0 left-0  w-56 h-screen transition-transform -translate-x-full sm:translate-x-0"
        aria-label="Sidebar"
      >
        <div className="relative h-full px-3 py-4 overflow-y-auto bg-gray-50 ">
          <ul className="space-y-2 font-medium">
            <li>
              <a
                href="/"
                className="flex items-center p-2 text-gray-900 rounded-lg  hover:bg-gray-100  group"
              >
                <FaHome className="w-5 h-5 text-gray-500 transition duration-75  group-hover:text-gray-900" />
                <span className="ml-3">主頁</span>
              </a>
            </li>
            <li>
              <a
                onClick={() => router.push("?tab=文章管理")}
                className="flex items-center p-2 text-gray-900 rounded-lg  hover:bg-gray-100 focus:bg-gray-200 group"
              >
                <MdArticle className="flex-shrink-0 w-5 h-5 text-gray-500 transition duration-75  group-hover:text-gray-900 " />
                <span className="flex-1 ml-3 whitespace-nowrap">文章管理</span>
              </a>
            </li>
            <li>
              <a
                onClick={() => router.push("?tab=首頁釘選")}
                className="flex items-center p-2 focus:bg-gray-200 text-gray-900 rounded-lg  hover:bg-gray-100  group"
              >
                <FaThumbtack className="flex-shrink-0 w-5 h-5 text-gray-500 transition duration-75  group-hover:text-gray-900 " />
                <span className="flex-1 ml-3 whitespace-nowrap">首頁釘選</span>
              </a>
            </li>
            <li>
              <a
                onClick={() => router.push("?tab=標籤管理")}
                className="flex items-center p-2 focus:bg-gray-200 text-gray-900 rounded-lg  hover:bg-gray-100  group"
              >
                <FaTags className="flex-shrink-0 w-5 h-5 text-gray-500 transition duration-75  group-hover:text-gray-900 " />
                <span className="flex-1 ml-3 whitespace-nowrap">標籤管理</span>
              </a>
            </li>
            <li>
              <a
                onClick={() => router.push("?tab=IG影片管理")}
                className="flex items-center p-2 focus:bg-gray-200 text-gray-900 rounded-lg  hover:bg-gray-100  group"
              >
                <FaInstagram className="flex-shrink-0 w-5 h-5 text-gray-500 transition duration-75  group-hover:text-gray-900 " />
                <span className="flex-1 ml-3 whitespace-nowrap">IG 影片管理</span>
              </a>
            </li>
            <li>
              <a
                onClick={() => router.push("?tab=頻道管理")}
                className="flex items-center p-2 focus:bg-gray-200 text-gray-900 rounded-lg  hover:bg-gray-100  group"
              >
                <RxVideo className="flex-shrink-0 w-5 h-5 text-gray-500 transition duration-75  group-hover:text-gray-900 " />
                <span className="flex-1 ml-3 whitespace-nowrap">頻道管理</span>
              </a>
            </li>
            <li>
              <a
                onClick={() => router.push("?tab=問答管理")}
                className="flex items-center p-2 focus:bg-gray-200 text-gray-900 rounded-lg  hover:bg-gray-100  group"
              >
                <FaQuestionCircle className="flex-shrink-0 w-5 h-5 text-gray-500 transition duration-75  group-hover:text-gray-900 " />
                <span className="flex-1 ml-3 whitespace-nowrap">問答管理</span>
              </a>
            </li>
          </ul>
          <button
            type="button"
            onClick={() => {
              clearToken();
              router.push("/");
            }}
            className="absolute bottom-4 left-3 right-3 flex items-center p-2 text-gray-900 rounded-lg hover:bg-gray-100 group"
          >
            <FaSignOutAlt className="flex-shrink-0 w-5 h-5 text-gray-500 transition duration-75 group-hover:text-gray-900" />
            <span className="ml-3">登出</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
