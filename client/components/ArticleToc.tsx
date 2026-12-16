import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { scrollToHeading } from './ArticleMap/ArticleTripMap';

// 文章目錄：
// - 電腦版：右欄的目錄清單，捲動文章時自動標出「正在讀的段落」，清單太長會自己捲到那一項
// - 「目前段落」列（TocBar）：捲進文章後，導覽列下方出現一條列（含閱讀進度），點了從右邊滑出完整目錄。
//   手機版一律用這個；電腦版有文章地圖時也用這個（右欄整個給地圖，目錄才不會被地圖擠得很小）

export interface TocItem {
  id: string;
  text: string;
  level: number;
}

/** 目前讀到哪個標題：最後一個已經捲過畫面上方 35% 的標題（跟文章地圖的判斷一致） */
export function useActiveHeading(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join(',');
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const line = window.innerHeight * 0.35;
      let current: string | null = null;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    // 圖片晚一點載入完會把段落往下推，載入完要重新判斷
    document.addEventListener('load', onScroll, true);
    check();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('load', onScroll, true);
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return active;
}

/** 點目錄：平滑捲到那個標題（扣掉導覽列高度），網址也換成 #標題，分享時可以直接連到那一段 */
function goTo(id: string) {
  scrollToHeading(id);
  history.replaceState(null, '', `#${id}`);
}

/** 目錄清單（電腦版右欄、手機版側欄共用） */
export function TocList({
  toc,
  activeId,
  onNavigate,
  className = '',
}: {
  toc: TocItem[];
  activeId: string | null;
  onNavigate?: () => void;
  className?: string;
}) {
  const listRef = useRef<HTMLUListElement>(null);

  // 正在讀的那一項跑出清單可見範圍時，把清單捲過去（只捲清單本身，不會帶動整頁）
  useEffect(() => {
    const list = listRef.current;
    const item = activeId ? list?.querySelector<HTMLElement>(`[data-toc="${activeId}"]`) : null;
    if (!list || !item) return;
    // 清單本身是 relative，項目的 offsetTop 就是相對於清單頂端的距離
    const top = item.offsetTop;
    const bottom = top + item.offsetHeight;
    if (top < list.scrollTop + 8 || bottom > list.scrollTop + list.clientHeight - 8) {
      list.scrollTo({ top: top - list.clientHeight / 3, behavior: 'smooth' });
    }
  }, [activeId]);

  return (
    <ul
      ref={listRef}
      className={`toc-scroll relative min-h-0 space-y-0.5 overflow-y-auto overscroll-contain text-sm leading-relaxed tracking-wide ${className}`}
    >
      {toc.map((item) => {
        const active = item.id === activeId;
        return (
          <li key={item.id} data-toc={item.id}>
            <a
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                if (onNavigate) {
                  // 手機側欄：先關掉側欄、解除捲動鎖定，再捲過去
                  onNavigate();
                  setTimeout(() => goTo(item.id), 60);
                } else {
                  goTo(item.id);
                }
              }}
              aria-current={active ? 'location' : undefined}
              className={`block border-l-2 py-1 pr-2 transition-colors ${
                active
                  ? 'border-[#b04c1e] font-semibold text-[#b04c1e]'
                  : // 只在有滑鼠的裝置才有 hover 變色：手機點過一項後，那一項會一直停在 hover 顏色，看起來像有兩個在讀的段落
                    'border-transparent text-gray-600 [@media(hover:hover)]:hover:text-[#b04c1e]'
              }`}
              style={{ paddingLeft: `${10 + (item.level - 1) * 12}px` }}
            >
              {item.text}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** 有滑鼠的裝置（電腦）：滑鼠移到目錄列就展開；觸控裝置沒有 hover，維持點了從側邊滑出 */
function useCanHover() {
  const [canHover, setCanHover] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const update = () => setCanHover(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return canHover;
}

/** 導覽列下方的「目前段落」列＋目錄（電腦：滑鼠移上去從右邊滑出；手機：點了從右邊滑出） */
export function TocBar({ toc, articleRef }: { toc: TocItem[]; articleRef: React.RefObject<HTMLElement> }) {
  const activeId = useActiveHeading(toc.map((t) => t.id));
  const [inArticle, setInArticle] = useState(false);
  const [progress, setProgress] = useState(0);
  const [open, setOpen] = useState(false);
  const [entered, setEntered] = useState(false);
  const [navHeight, setNavHeight] = useState(56); // 導覽列高度（手機 56px，電腦比較高），列要接在它正下方
  const canHover = useCanHover();
  // 電腦版從右邊滑出的目錄：hover 打開；pinned＝點過列，滑鼠移開也不收
  const [peek, setPeek] = useState(false);
  const pinned = useRef(false);
  // 側欄寬度：文章內文右邊到螢幕右邊的空間（留 24px 間隔），最寬 400；空間太小（窄螢幕）至少 300
  const [peekWidth, setPeekWidth] = useState(360);
  useEffect(() => {
    if (!peek) return;
    const right = articleRef.current?.getBoundingClientRect().right ?? 0;
    setPeekWidth(Math.max(300, Math.min(400, window.innerWidth - right - 24)));
  }, [peek, articleRef]);
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>();
  // 滑鼠只是經過（例如要去點導覽列）不要馬上展開；離開後稍微等一下再收，讓滑鼠有時間從列移到清單上
  const hoverOpen = () => {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setPeek(true), 120);
  };
  const hoverClose = () => {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => {
      if (!pinned.current) setPeek(false);
    }, 400);
  };
  const closePeek = () => {
    clearTimeout(hoverTimer.current);
    setPeek(false);
    pinned.current = false;
  };
  useEffect(() => () => clearTimeout(hoverTimer.current), []);
  // 展開時按 Esc 收起來；捲出文章（列消失）時也收起來
  useEffect(() => {
    if (!peek) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closePeek();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [peek]);
  useEffect(() => {
    if (!inArticle) closePeek();
  }, [inArticle]);

  // 捲進文章內文才顯示（還在看標題、封面時不需要），讀完文章（到相關文章）就收起來；順便算閱讀進度
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = articleRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const nav = document.getElementById('site-nav')?.getBoundingClientRect().height ?? 0;
      setNavHeight(nav);
      setInArticle(r.top < nav + 8 && r.bottom > window.innerHeight * 0.4);
      const total = r.height - window.innerHeight * 0.6;
      setProgress(total > 0 ? Math.min(1, Math.max(0, (nav - r.top) / total)) : 0);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [articleRef]);

  // 側欄打開：滑進來、鎖住後面的捲動、Esc 關閉
  useEffect(() => {
    if (!open) {
      setEntered(false);
      return;
    }
    requestAnimationFrame(() => setEntered(true));
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (toc.length === 0) return null;
  const current = toc.find((t) => t.id === activeId);

  return (
    <>
      <button
        id="toc-bar"
        type="button"
        onClick={() => {
          if (!canHover) return setOpen(true);
          // 電腦：點一下固定展開，再點一下收起來
          if (peek && pinned.current) closePeek();
          else {
            clearTimeout(hoverTimer.current);
            setPeek(true);
            pinned.current = true;
          }
        }}
        onMouseEnter={canHover ? hoverOpen : undefined}
        onMouseLeave={canHover ? hoverClose : undefined}
        aria-expanded={canHover ? peek : undefined}
        aria-label="打開目錄"
        aria-hidden={!inArticle}
        tabIndex={inArticle ? 0 : -1}
        style={{ top: navHeight }}
        className={`fixed inset-x-0 z-30 h-10 border-b border-gray-200 bg-white/95 text-left text-sm shadow-sm backdrop-blur transition-all duration-200 ${
          inArticle ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-2 opacity-0'
        }`}
      >
        {/* 內容對齊文章的寬度（電腦版不會拉到整個螢幕寬） */}
        <span className="mx-auto flex h-full max-w-[1000px] items-center gap-2 px-4 sm:px-6">
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-[#b04c1e]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M4 5h12M4 10h12M4 15h8" />
        </svg>
        <span className="shrink-0 text-xs font-semibold text-gray-500">目錄</span>
        <span className="min-w-0 flex-1 truncate font-semibold text-gray-900">{current?.text ?? toc[0].text}</span>
        {/* 目錄從右邊滑出；電腦版展開時箭頭翻過來 */}
        <svg
          viewBox="0 0 20 20"
          className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${peek ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
        >
          <path d="M8 5l5 5-5 5" />
        </svg>
        </span>
        {/* 閱讀進度 */}
        <span className="absolute bottom-0 left-0 h-0.5 bg-[#ad864c]" style={{ width: `${progress * 100}%` }} />
      </button>

      {/* 電腦版：從畫面右邊滑出（不遮暗文章、不鎖捲動）。寬度只用到文章內文右邊的空間，
          所以只會蓋到右欄的地圖，不會擋到正在讀的內文 */}
      {canHover && inArticle && (
        <nav
          aria-label="文章目錄"
          onMouseEnter={hoverOpen}
          onMouseLeave={hoverClose}
          style={{ top: navHeight + 40, width: peekWidth }}
          className={`fixed bottom-0 right-0 z-[55] flex flex-col border-l border-gray-200 bg-white shadow-xl transition-transform duration-200 ease-out ${
            peek ? 'translate-x-0' : 'pointer-events-none translate-x-full'
          }`}
        >
          <p className="shrink-0 px-5 pb-1 pt-4 text-xs font-semibold tracking-wider text-gray-400">目錄</p>
          <TocList toc={toc} activeId={activeId} onNavigate={closePeek} className="flex-1 px-3 pb-4" />
        </nav>
      )}

      {open &&
        createPortal(
          <div className="fixed inset-0 z-[65]" role="dialog" aria-modal="true" aria-label="文章目錄">
            <div
              onClick={() => setOpen(false)}
              className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${entered ? 'opacity-100' : 'opacity-0'}`}
            />
            <nav
              className={`absolute inset-y-0 right-0 flex w-[85%] max-w-sm flex-col bg-white shadow-xl transition-transform duration-300 ease-out ${
                entered ? 'translate-x-0' : 'translate-x-full'
              }`}
            >
              <div className="flex h-14 shrink-0 items-center justify-between border-b border-gray-100 pl-5 pr-2">
                <p className="font-semibold text-gray-900">目錄</p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="關閉目錄"
                  className="flex h-10 w-10 items-center justify-center rounded-full p-0 text-gray-600 hover:bg-gray-100"
                >
                  <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                    <path d="M5 5l10 10M15 5L5 15" />
                  </svg>
                </button>
              </div>
              <TocList
                toc={toc}
                activeId={activeId}
                onNavigate={() => setOpen(false)}
                className="flex-1 px-3 py-3"
              />
              <div className="h-1 shrink-0 bg-gray-100" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
                <div className="h-full bg-[#ad864c]" style={{ width: `${progress * 100}%` }} />
              </div>
            </nav>
          </div>,
          document.body,
        )}
    </>
  );
}
