import React from "react";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { getToken, clearToken } from "../lib/authToken";

// 導覽列的項目：中文＋英文小字
// fullReload：原本就用一般 <a> 整頁重新載入的頁面（例如地圖頁），維持原本的行為
const NAV_ITEMS = [
  { href: "/", zh: "活動總覽", en: "Home" },
  { href: "/RecordPage/RecordPage", zh: "山行日誌", en: "Mountain Journal" },
  { href: "/MapPage/MapPage", zh: "山行地圖", en: "Trail Map", fullReload: true },
  { href: "/VedioPage/VedioPage", zh: "山行頻道", en: "Trail Films", fullReload: true },
  { href: "/DivingPage/DivingPage", zh: "潛行日誌", en: "Dive Log", fullReload: true },
  { href: "/EuropePage/EuropePage", zh: "歐洲日誌", en: "Europe Diary", fullReload: true },
  { href: "/DiaryPage/DiaryPage", zh: "日常隨筆", en: "Daily Notes", fullReload: true },
  { href: "/QAPage/QAPage", zh: "問題解惑", en: "Q & A", fullReload: true },
];

export default function Nav() {
  const [isNavExpanded, setIsNavExpanded] = useState(false);
  const [isMobileView, setIsMobileView] = useState(false);
  // 有登入才顯示「後台管理」「登出」；一般讀者看不到任何登入相關的連結
  const [isLogin, setIsLogin] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setIsLogin(Boolean(getToken()));
  }, [router.asPath]);

  const handleLogout = () => {
    clearToken();
    setIsLogin(false);
    router.push("/");
  };

  useEffect(() => {
    function handleResize() {
      setIsMobileView(window.innerWidth < 768);
    }

    window.addEventListener("resize", handleResize);
    handleResize();

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <div className="flex sticky top-0 z-50 shadow-sm">
      <nav className="bg-white  border-gray-200  w-full mx-auto">
        <div
          className={`flex flex-wrap mx-2 py-3 items-center  ${isMobileView ? "justify-end" : " justify-center"}`}
        >
          <button
            className="inline-flex items-center p-2 w-10 h-10 justify-center text-sm text-gray-500 rounded-lg md:hidden hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-200 "
            onClick={() => setIsNavExpanded(!isNavExpanded)}
          >
            <span className="sr-only">Open main menu</span>
            <svg
              className="w-5 h-5"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 17 14"
            >
              <path
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M1 1h15M1 7h15M1 13h15"
              />
            </svg>
          </button>
          <div
            className={`${
              isNavExpanded ? "block right-0" : "hidden right-0"
            } w-full md:block md:w-auto`}
            id="navbar-dropdown"
          >
            <ul className="flex flex-col md:p-0 mt-4 border justify-center rounded-lg font-semibold bg-gray-50 md:space-x-4 lg:space-x-6 xl:space-x-8 rtl:space-x-reverse md:flex-row md:mt-0 md:border-0 md:bg-white ">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/"
                    ? router.pathname === "/"
                    : router.pathname.startsWith(item.href);
                const LinkTag = item.fullReload ? "a" : Link;
                return (
                  <li key={item.href}>
                    <LinkTag
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      // 手機：中文在左、英文在右；電腦：中文在上、英文小字在下
                      className={`group flex items-baseline justify-between md:flex-col md:items-center py-2 px-3 md:p-0 rounded hover:bg-gray-100 md:hover:bg-transparent ${
                        active ? "text-[#885f58]" : "text-gray-900"
                      } md:hover:text-[#885f58]`}
                    >
                      <span>{item.zh}</span>
                      <span
                        aria-hidden
                        className="text-[11px] md:text-[10px] font-normal tracking-[0.18em] uppercase leading-none text-[#ad864c] md:mt-1 md:hidden lg:block"
                      >
                        {item.en}
                      </span>
                    </LinkTag>
                  </li>
                );
              })}
              {isLogin && (
                <li>
                  <Link
                    href="/Dashboard/Dashboard?tab=文章管理"
                    className="block mr-4 py-2 px-3 text-red-900 rounded hover:bg-gray-100 md:hover:bg-transparent md:border-0 md:hover:text-[#885f58] md:p-0"
                  >
                    後台管理
                  </Link>
                </li>
              )}
              {isLogin && (
                <li>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="block w-full text-left mr-4 py-2 px-3 text-red-900 rounded hover:bg-gray-100 md:hover:bg-transparent md:border-0 md:hover:text-[#885f58] md:p-0"
                  >
                    登出
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>
      </nav>
    </div>
  );
}
