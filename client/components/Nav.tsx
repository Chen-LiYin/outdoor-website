import React from 'react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { getToken, clearToken } from '../lib/authToken';

// 導覽列的項目：中文＋英文小字
// fullReload：原本就用一般 <a> 整頁重新載入的頁面（例如地圖頁），維持原本的行為
// hidden：暫時不放在導覽列（頁面還在，網址打得開；要恢復就把 hidden 拿掉）
const ALL_NAV_ITEMS: {
  href: string;
  zh: string;
  en: string;
  fullReload?: boolean;
  hidden?: boolean;
}[] = [
  { href: '/', zh: '活動總覽', en: 'Home' },
  { href: '/RecordPage/RecordPage', zh: '山行日誌', en: 'Mountain Journal' },
  {
    href: '/MapPage/MapPage',
    zh: '山行地圖',
    en: 'Trail Map',
    fullReload: true,
  },
  {
    href: '/VedioPage/VedioPage',
    zh: '山行頻道',
    en: 'Trail Films',
    fullReload: true,
  },
  {
    href: '/DivingPage/DivingPage',
    zh: '潛行日誌',
    en: 'Dive Log',
    fullReload: true,
    hidden: true,
  },
  {
    href: '/EuropePage/EuropePage',
    zh: '歐洲日誌',
    en: 'Europe Diary',
    fullReload: true,
  },
  {
    href: '/DiaryPage/DiaryPage',
    zh: '日常隨筆',
    en: 'Daily Notes',
    fullReload: true,
  },
  {
    href: '/QAPage/QAPage',
    zh: '問題解惑',
    en: 'Q & A',
    fullReload: true,
    hidden: true,
  },
];
const NAV_ITEMS = ALL_NAV_ITEMS.filter((item) => !item.hidden);

function SearchIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden
    >
      <circle cx="9" cy="9" r="5.5" />
      <path d="M13 13l4 4" />
    </svg>
  );
}

export default function Nav() {
  const [open, setOpen] = useState(false);
  // 有登入才顯示「後台管理」「登出」；一般讀者看不到任何登入相關的連結
  const [isLogin, setIsLogin] = useState(false);
  const router = useRouter();

  const isActive = (href: string) =>
    href === '/' ? router.pathname === '/' : router.pathname.startsWith(href);

  useEffect(() => {
    setIsLogin(Boolean(getToken()));
    setOpen(false); // 換頁就把手機選單收起來
  }, [router.asPath]);

  // 手機選單打開時：鎖住後面頁面的捲動、按 Esc 收起、視窗拉寬到電腦版也自動收起
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onResize = () => window.innerWidth >= 768 && setOpen(false);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  const handleLogout = () => {
    clearToken();
    setIsLogin(false);
    setOpen(false);
    router.push('/');
  };

  return (
    // id="site-nav"：文章編輯器（CKEditorField）會量這條的高度，讓工具列黏在導覽列正下方
    <header id="site-nav" className="sticky top-0 z-50 bg-white shadow-sm">
      {/* ===== 手機版：左邊 logo、右邊選單按鈕 ===== */}
      <div className="md:hidden relative z-20 flex items-center justify-between h-14 px-4 bg-white">
        <Link href="/" aria-label="回首頁" className="flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="Jerry's Diary" className="h-8 w-auto" />
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/search"
            aria-label="搜尋文章"
            className="flex w-10 h-10 items-center justify-center rounded-full text-[#3d2a1c] hover:bg-[#f3ece1]"
          >
            <SearchIcon className="w-5 h-5" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? '關閉選單' : '開啟選單'}
            className="relative w-10 h-10 -mr-2 p-0 rounded-full text-[#3d2a1c] hover:bg-[#f3ece1] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ad864c]"
          >
            {/* 三條線，打開時變成 X */}
            {[-6, 0, 6].map((y, i) => (
              <span
                key={i}
                aria-hidden
                className="absolute left-1/2 top-1/2 h-[1.5px] w-5 -ml-2.5 bg-current rounded transition-all duration-300"
                style={{
                  transform: open
                    ? i === 1
                      ? 'scaleX(0)'
                      : `rotate(${i === 0 ? 45 : -45}deg)`
                    : `translateY(${y}px)`,
                  opacity: open && i === 1 ? 0 : 1,
                }}
              />
            ))}
          </button>
        </div>
      </div>

      {/* 手機選單後面的半透明遮罩：點選單以外的地方就收起來 */}
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={`md:hidden fixed inset-0 top-14 z-0 bg-black/30 backdrop-blur-[1px] transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* 手機選單：浮在頁面上方，從導覽列底下展開，不會把頁面往下推 */}
      <nav
        id="mobile-menu"
        aria-label="主選單"
        className={`md:hidden absolute left-0 right-0 top-full z-10 bg-white shadow-lg rounded-b-2xl overflow-y-auto max-h-[calc(100dvh-3.5rem)] transition-all duration-300 ease-out ${
          open
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 -translate-y-3 pointer-events-none invisible'
        }`}
      >
        <ul className="px-6 pt-2 pb-6">
          {NAV_ITEMS.map((item, i) => {
            const active = isActive(item.href);
            const LinkTag = item.fullReload ? 'a' : Link;
            return (
              <li
                key={item.href}
                className="border-b border-[#ad864c]/15 last:border-0 transition-all duration-300"
                style={{
                  transitionDelay: open ? `${60 + i * 30}ms` : '0ms',
                  opacity: open ? 1 : 0,
                  transform: open ? 'none' : 'translateY(-4px)',
                }}
              >
                <LinkTag
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-baseline justify-between py-3.5 ${
                    active ? 'text-[#885f58]' : 'text-gray-900'
                  }`}
                >
                  <span className="flex items-center gap-2 text-base font-semibold">
                    {/* 目前所在頁面前面一個小圓點 */}
                    <span
                      aria-hidden
                      className={`w-1.5 h-1.5 rounded-full bg-[#ad864c] ${active ? '' : 'opacity-0'}`}
                    />
                    {item.zh}
                  </span>
                  <span
                    aria-hidden
                    className="text-[11px] tracking-[0.18em] uppercase text-[#ad864c]"
                  >
                    {item.en}
                  </span>
                </LinkTag>
              </li>
            );
          })}
          {isLogin && (
            <li className="flex gap-3 pt-4">
              <Link
                href="/Dashboard/Dashboard?tab=文章管理"
                className="flex-1 text-center py-2 rounded-full border border-[#885f58]/40 text-red-900 text-sm font-semibold"
              >
                後台管理
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 py-2 rounded-full border border-[#885f58]/40 text-red-900 text-sm font-semibold"
              >
                登出
              </button>
            </li>
          )}
        </ul>
      </nav>

      {/* ===== 電腦版：維持原本的橫排 ===== */}
      <nav
        aria-label="主選單"
        className="hidden md:flex justify-center mx-2 py-3"
      >
        <ul className="flex flex-row items-start font-semibold md:space-x-4 lg:space-x-6 xl:space-x-8">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            const LinkTag = item.fullReload ? 'a' : Link;
            return (
              <li key={item.href}>
                <LinkTag
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`group flex flex-col items-center ${
                    active ? 'text-[#885f58]' : 'text-gray-900'
                  } hover:text-[#885f58]`}
                >
                  <span>{item.zh}</span>
                  <span
                    aria-hidden
                    className="text-[10px] font-normal tracking-[0.18em] uppercase leading-none text-[#ad864c] mt-1 hidden lg:block"
                  >
                    {item.en}
                  </span>
                </LinkTag>
              </li>
            );
          })}
          <li>
            <Link
              href="/search"
              aria-label="搜尋文章"
              title="搜尋文章"
              aria-current={router.pathname === '/search' ? 'page' : undefined}
              className={`flex flex-col items-center hover:text-[#885f58] ${
                router.pathname === '/search'
                  ? 'text-[#885f58]'
                  : 'text-gray-900'
              }`}
            >
              <SearchIcon className="w-5 h-5 mt-0.5" />
            </Link>
          </li>
          {isLogin && (
            <li>
              <Link
                href="/Dashboard/Dashboard?tab=文章管理"
                className="block mr-4 text-red-900 hover:text-[#885f58]"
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
                className="block p-0 mr-4 text-red-900 hover:text-[#885f58]"
              >
                登出
              </button>
            </li>
          )}
        </ul>
      </nav>
    </header>
  );
}
