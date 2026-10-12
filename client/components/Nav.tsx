import React from "react";
import Link from "next/link";
import { useState, useEffect } from "react";

export default function Nav() {
  const [isNavExpanded, setIsNavExpanded] = useState(false);
  const [isDropdownExpanded, setIsDropdownExpanded] = useState(false);
  const [isMobileView, setIsMobileView] = useState(false);
  const [isLogin, setIsLogin] = useState(true);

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

  const toggleDropdown = () => {
    if (isMobileView) {
      setIsDropdownExpanded(!isDropdownExpanded);
    }
  };

  const showDropdown = () => {
    if (!isMobileView) {
      setIsDropdownExpanded(true);
    }
  };

  const hideDropdown = () => {
    if (!isMobileView) {
      setIsDropdownExpanded(false);
    }
  };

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
            <ul className="flex flex-col md:p-0 mt-4 border justify-center rounded-lg font-semibold bg-gray-50 md:space-x-8 rtl:space-x-reverse md:flex-row md:mt-0 md:border-0 md:bg-white ">
              <li className="block py-2 px-3 text-gray-900 rounded hover:bg-gray-100  md:hover:bg-transparent md:border-0 md:hover:text-[#885f58] md:p-0">
                <Link href="/">活動總覽</Link>
              </li>
              <li
                onMouseEnter={showDropdown}
                onMouseLeave={hideDropdown}
                role="button"
                className="relative"
              >
                <button
                  onClick={toggleDropdown}
                  className="py-2 px-3 flex items-center justify-between w-full text-gray-900 rounded hover:bg-gray-100 md:hover:bg-transparent md:hover:text-[#885f58] md:p-0 md:w-auto"
                >
                  <a href="/RecordPage/RecordPage">山行日誌</a>

                  <svg
                    className="w-2.5 h-2.5 ms-2.5 m-1"
                    aria-hidden="true"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 10 6"
                  >
                    <path
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="m1 1 4 4 4-4"
                    />
                  </svg>
                </button>
                {/* 下拉菜單 */}
                {isDropdownExpanded && (
                  <div className="">
                    <div
                      className={`${
                        isMobileView
                          ? "w-[98%] mx-2 ease-out duration-500 "
                          : "absolute w-36"
                      }  bg-white rounded-lg shadow-lg z-20  group-hover:block fade-in`}
                      id="dropdownNavbar"
                    >
                      <ul className="py-2 text-sm text-gray-700">
                        <li>
                          <a
                            href="#"
                            className="block px-4 py-2 hover:bg-gray-100"
                          >
                            百岳登山
                          </a>
                        </li>
                        <li>
                          <a
                            href="#"
                            className="block px-4 py-2 hover:bg-gray-100"
                          >
                            中級山
                          </a>
                        </li>
                        <li>
                          <a
                            href="#"
                            className="block px-4 py-2 hover:bg-gray-100"
                          >
                            歷史古道
                          </a>
                        </li>
                      </ul>
                    </div>
                  </div>
                )}
              </li>
              <li>
                <a
                  href="/MapPage/MapPage"
                  className="block py-2 px-3 text-gray-900 rounded hover:bg-gray-100 md:hover:bg-transparent md:border-0 md:hover:text-[#885f58] md:p-0 "
                >
                  山行地圖
                </a>
              </li>
              <li>
                <a
                  href="/VedioPage/VedioPage"
                  className="block py-2 px-3 text-gray-900 rounded hover:bg-gray-100 md:hover:bg-transparent md:border-0 md:hover:text-[#885f58] md:p-0 "
                >
                  山行頻道
                </a>
              </li>
              <li>
                <a
                  href="/PhotoPage/PhotoPage"
                  className="block py-2 px-3 text-gray-900 rounded hover:bg-gray-100 md:hover:bg-transparent md:border-0 md:hover:text-[#885f58] md:p-0 "
                >
                  山行相簿
                </a>
              </li>
              <li>
                <a
                  href="/DiaryPage/DiaryPage"
                  className="block py-2 px-3 text-gray-900 rounded hover:bg-gray-100 md:hover:bg-transparent md:border-0 md:hover:text-[#885f58] md:p-0 "
                >
                  日常隨筆
                </a>
              </li>{" "}
              <li>
                <a
                  href="/QAPage/QAPage"
                  className="block py-2 px-3 text-gray-900 rounded hover:bg-gray-100 md:hover:bg-transparent md:border-0 md:hover:text-[#885f58] md:p-0 "
                >
                  問題解惑
                </a>
              </li>
              {isLogin ? (
                <li>
                  <a className="block py-2 px-3 text-gray-900 rounded md:hover:bg-transparent md:border-0 md:hover:text-[#885f58] md:p-0 ">
                    {"哈囉 xxx "}
                  </a>
                </li>
              ) : (
                <li>
                  <a
                    href="/Login/Login"
                    className="block py-2 px-3 text-gray-900 rounded hover:bg-gray-100 md:hover:bg-transparent md:border-0 md:hover:text-[#885f58] md:p-0 "
                  >
                    {"登入"}
                  </a>
                </li>
              )}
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
                  <Link
                    href=""
                    className="block mr-4 py-2 px-3 text-red-900 rounded hover:bg-gray-100 md:hover:bg-transparent md:border-0 md:hover:text-[#885f58] md:p-0"
                  >
                    登出
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>
      </nav>
    </div>
  );
}
