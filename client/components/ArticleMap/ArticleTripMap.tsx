import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import TripMapCanvas, { MapFocus, focusedIndexes } from './TripMapCanvas';
import { ResolvedPlace, dayColor, googleMapsUrl } from '../../lib/articlePlaces';
import { loadGpx } from '../../lib/gpx';

/** 行程有哪幾天：地點的天數，加上 GPX 軌跡的天數（GPX 要下載完才知道） */
export function useTripDays(places: ResolvedPlace[], gpxUrl?: string | null) {
  const [gpxDays, setGpxDays] = useState<number[]>([]);
  useEffect(() => {
    if (!gpxUrl) return;
    let cancelled = false;
    loadGpx(gpxUrl)
      .then((g) => !cancelled && setGpxDays(g.tracks.map((t) => t.day)))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [gpxUrl]);
  return Array.from(new Set([...places.map((p) => p.day), ...gpxDays])).sort((a, b) => a - b);
}

/** 是不是電腦版（lg 以上，跟文章頁右欄出現的寬度一致）；伺服器端和第一次渲染時是 null */
export function useIsDesktop() {
  const [desktop, setDesktop] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return desktop;
}

/** 捲到文章標題的位置（扣掉置頂導覽列、手機版「目前段落」列的高度，標題才不會被蓋住） */
export function scrollToHeading(headingId: string | null) {
  if (!headingId) return;
  const el = document.getElementById(headingId);
  if (!el) return;
  const nav = document.getElementById('site-nav')?.getBoundingClientRect().height ?? 0;
  // 手機版目錄列（components/ArticleToc.tsx）：有顯示的話也要扣掉
  const bar = document.getElementById('toc-bar');
  const barHeight = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().height : 0;
  window.scrollTo({
    top: el.getBoundingClientRect().top + window.scrollY - nav - barHeight - 16,
    behavior: 'smooth',
  });
}

function DayLegend({
  list,
  activeDay,
  onPick,
  nowrap = false,
}: {
  list: number[];
  activeDay?: number | null;
  onPick?: (day: number | null) => void;
  nowrap?: boolean; // 排成一行（放不下就左右滑），用在手機全螢幕地圖的上方
}) {
  return (
    <div
      className={`flex items-center gap-1.5 text-xs ${nowrap ? 'flex-nowrap [&>*]:shrink-0' : 'flex-wrap'}`}
    >
      {onPick && (
        <button
          type="button"
          onClick={() => onPick(null)}
          className={`trip-day-pill ${activeDay == null ? 'is-on' : ''}`}
        >
          全部
        </button>
      )}
      {list.map((d) => (
        <button
          key={d}
          type="button"
          onClick={() => onPick?.(d)}
          disabled={!onPick}
          className={`trip-day-pill ${activeDay === d ? 'is-on' : ''}`}
          style={{ '--pin': dayColor(d) } as React.CSSProperties}
        >
          <span className="w-2 h-2 rounded-full" style={{ background: dayColor(d) }} />
          Day {d}
        </button>
      ))}
    </div>
  );
}

// ───────────────────────── 電腦版：右欄固定的地圖，跟著文章捲動換對焦 ─────────────────────────

export function TripMapDesktop({
  mapClassName = 'h-72',
  places,
  tocIds,
  sectionDay,
  gpxUrl,
  focus,
  setFocus,
}: {
  mapClassName?: string; // 地圖高度（右欄只有地圖時可以高一點）
  places: ResolvedPlace[];
  tocIds: string[];
  sectionDay: Record<string, number>; // 標題 id → 屬於第幾天（「D3」標題和它底下的小標題）
  gpxUrl?: string | null;
  focus: MapFocus;
  setFocus: (f: MapFocus) => void;
}) {
  const dayList = useTripDays(places, gpxUrl);
  const lastSection = useRef<string | null>('init');
  // 點了地圖或天數按鈕、頁面正在自動捲過去的這段時間，不要讓「捲動對焦」把剛選好的對焦蓋掉
  const holdUntil = useRef(0);
  const jumpTo = (headingId: string | null, f: MapFocus) => {
    setFocus(f);
    if (!headingId) return;
    holdUntil.current = Date.now() + 1200;
    scrollToHeading(headingId);
  };

  // 捲動時找出「目前讀到哪個標題」：最後一個已經捲過畫面上方 35% 的標題。
  // 那個標題底下有地點，地圖就對焦過去；沒有地點但屬於某一天（例如「D3 7/21」），就對焦那一天；
  // 都不是就顯示全部行程。只有「換段落」時才動，所以讀者自己點了某個地點之後，在同一段裡捲動不會被拉走
  useEffect(() => {
    const anchors = new Set(places.map((p) => p.headingId).filter(Boolean));
    const targetOf = (id: string | null): MapFocus => {
      if (id && anchors.has(id)) return { type: 'heading', headingId: id };
      const day = id ? sectionDay[id] : undefined;
      if (day != null && dayList.includes(day)) return { type: 'day', day };
      return { type: 'all' };
    };
    let raf = 0;
    const check = () => {
      raf = 0;
      const line = window.innerHeight * 0.35;
      let current: string | null = null;
      for (const id of tocIds) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      const target = targetOf(current);
      const key = JSON.stringify(target);
      if (key === lastSection.current) return;
      lastSection.current = key;
      if (Date.now() < holdUntil.current) return;
      setFocus(target);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    // 文章裡的圖片晚一點才載入完，會把下面的段落往下推，載入完要重新判斷一次讀到哪
    document.addEventListener('load', onScroll, true);
    check();
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('load', onScroll, true);
      cancelAnimationFrame(raf);
    };
    // dayList 用字串比較，避免每次渲染都是新陣列而重新綁事件
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places, tocIds, sectionDay, dayList.join(), setFocus]);

  const idx = focusedIndexes(places, focus);
  // 地圖現在對焦的是哪一天：點了天數按鈕、捲到某一天的段落，或對焦的地點都是同一天
  const activeDay =
    focus.type === 'day'
      ? focus.day
      : focus.type !== 'all' && idx.length && new Set(idx.map((i) => places[i].day)).size === 1
        ? places[idx[0]].day
        : null;
  const names = idx.map((i) => places[i].name).join(' → ');
  const caption =
    focus.type === 'place'
      ? places[focus.index]?.name
      : focus.type === 'all'
        ? `完整行程 · ${places.length ? `${places.length} 個地點` : `${dayList.length} 天`}`
        : `Day ${activeDay ?? ''}${names ? ` · ${names}` : ''}`;

  return (
    <div className="mb-6 shrink-0">
      <div className="relative">
        <TripMapCanvas
          places={places}
          focus={focus}
          gpxUrl={gpxUrl}
          className={`${mapClassName} rounded-lg border border-[#e2d6c3]`}
          onPlaceClick={(i) => {
            jumpTo(places[i].headingId, { type: 'place', index: i });
          }}
        />
        {focus.type !== 'all' && (
          <button
            type="button"
            onClick={() => setFocus({ type: 'all' })}
            className="absolute top-2 right-2 z-[500] rounded-full bg-white/90 px-2.5 py-1 text-xs text-gray-700 shadow hover:bg-white"
          >
            看全部
          </button>
        )}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-gray-500 line-clamp-2">{caption}</p>
      <div className="mt-2">
        <DayLegend
          list={dayList}
          activeDay={activeDay}
          // 點某一天：地圖對焦那一天，文章也捲到那一天的段落（「D3」標題，或那天第一個地點的標題）
          onPick={(d) =>
            d == null
              ? setFocus({ type: 'all' })
              : jumpTo(
                  tocIds.find((id) => sectionDay[id] === d) ??
                    places.find((p) => p.day === d && p.headingId)?.headingId ??
                    null,
                  { type: 'day', day: d },
                )
          }
        />
      </div>
    </div>
  );
}

// ───────────────────────── 手機版：總覽小地圖＋浮動按鈕＋全螢幕地圖 ─────────────────────────

export function TripMapMobile({
  places,
  gpxUrl,
  sheetIndex,
  setSheetIndex,
}: {
  places: ResolvedPlace[];
  gpxUrl?: string | null;
  // null：關閉；-1：打開但看全部；0 以上：打開並對焦在這個地點
  sheetIndex: number | null;
  setSheetIndex: (i: number | null) => void;
}) {
  const overviewRef = useRef<HTMLDivElement>(null);
  const [showFab, setShowFab] = useState(false);
  const dayList = useTripDays(places, gpxUrl);

  // 總覽小地圖捲出畫面後，才在左下角出現「地圖」浮動按鈕
  useEffect(() => {
    const el = overviewRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) =>
      setShowFab(!e.isIntersecting && e.boundingClientRect.top < 0),
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <div ref={overviewRef} className="mt-6">
        <button
          type="button"
          onClick={() => setSheetIndex(-1)}
          className="relative block w-full p-0 rounded-lg overflow-hidden border border-[#e2d6c3] text-left"
          aria-label="打開行程地圖"
        >
          <TripMapCanvas
            places={places}
            focus={{ type: 'all' }}
            gpxUrl={gpxUrl}
            interactive={false}
            className="aspect-[16/10] w-full pointer-events-none"
          />
          <span className="absolute bottom-2 right-2 z-[500] flex items-center gap-1 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#3d2a1c] shadow">
            <MapIcon /> 展開互動地圖
          </span>
        </button>
        <div className="mt-2 flex items-center justify-between gap-2">
          <DayLegend list={dayList} />
          {places.length > 0 && <span className="shrink-0 text-xs text-gray-500">{places.length} 個地點</span>}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setSheetIndex(-1)}
        aria-label="打開行程地圖"
        className={`fixed left-4 bottom-6 z-40 flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#3d2a1c] shadow-lg ring-1 ring-black/5 transition-all duration-300 ${
          showFab && sheetIndex === null ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <MapIcon /> 地圖
      </button>

      {sheetIndex !== null && (
        <MapSheet
          places={places}
          gpxUrl={gpxUrl}
          dayList={dayList}
          startIndex={sheetIndex}
          onClose={() => setSheetIndex(null)}
        />
      )}
    </>
  );
}

function MapSheet({
  places,
  gpxUrl,
  dayList,
  startIndex,
  onClose,
}: {
  places: ResolvedPlace[];
  gpxUrl?: string | null;
  dayList: number[];
  startIndex: number;
  onClose: () => void;
}) {
  const [dayFilter, setDayFilter] = useState<number | null>(null);
  const [focus, setFocus] = useState<MapFocus>(
    startIndex >= 0 ? { type: 'place', index: startIndex } : { type: 'all' },
  );
  const [entered, setEntered] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);
  const suppressScroll = useRef(false);
  const scrollTimer = useRef<ReturnType<typeof setTimeout>>();

  const visible = places
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => dayFilter == null || p.day === dayFilter);

  // 打開時從下方滑上來；鎖住後面文章的捲動；Esc 關閉
  useEffect(() => {
    requestAnimationFrame(() => setEntered(true));
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  // 把某張卡片捲到中間（不觸發「卡片換了→地圖移動」，因為地圖已經自己對焦好了）
  const scrollCardIntoView = (placeIndex: number, smooth: boolean) => {
    const strip = stripRef.current;
    const card = strip?.querySelector<HTMLElement>(`[data-card="${placeIndex}"]`);
    if (!strip || !card) return;
    suppressScroll.current = true;
    strip.scrollTo({
      left: card.offsetLeft - (strip.clientWidth - card.clientWidth) / 2,
      behavior: smooth ? 'smooth' : 'auto',
    });
    setTimeout(() => (suppressScroll.current = false), smooth ? 500 : 50);
  };

  useEffect(() => {
    if (startIndex >= 0) scrollCardIntoView(startIndex, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 讀者左右滑卡片：停下來時，哪張卡片在中間，地圖就移到那個地點
  const onStripScroll = () => {
    if (suppressScroll.current) return;
    clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => {
      const strip = stripRef.current;
      if (!strip) return;
      const center = strip.scrollLeft + strip.clientWidth / 2;
      let best: number | null = null;
      let bestDist = Infinity;
      strip.querySelectorAll<HTMLElement>('[data-card]').forEach((c) => {
        const d = Math.abs(c.offsetLeft + c.clientWidth / 2 - center);
        if (d < bestDist) {
          bestDist = d;
          best = Number(c.dataset.card);
        }
      });
      if (best !== null) setFocus({ type: 'place', index: best });
    }, 90);
  };

  const pickDay = (d: number | null) => {
    setDayFilter(d);
    setFocus(d == null ? { type: 'all' } : { type: 'day', day: d });
    suppressScroll.current = true;
    stripRef.current?.scrollTo({ left: 0 });
    setTimeout(() => (suppressScroll.current = false), 50);
  };

  const goToSection = (p: ResolvedPlace) => {
    onClose();
    // 等全螢幕地圖關掉、文章恢復可以捲動之後再捲過去
    setTimeout(() => scrollToHeading(p.headingId), 60);
  };

  const activeIndex = focus.type === 'place' ? focus.index : null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="行程地圖"
      className={`fixed inset-0 z-[60] flex flex-col bg-white transition-transform duration-300 ease-out ${
        entered ? 'translate-y-0' : 'translate-y-full'
      }`}
    >
      <div className="flex items-center justify-between gap-3 px-4 h-14 shrink-0 border-b border-gray-100">
        <div className="trip-card-strip min-w-0 overflow-x-auto">
          <DayLegend list={dayList} activeDay={dayFilter} onPick={pickDay} nowrap />
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="關閉地圖"
          className="shrink-0 w-9 h-9 p-0 rounded-full flex items-center justify-center text-gray-700 hover:bg-gray-100"
        >
          <svg viewBox="0 0 20 20" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      </div>

      <TripMapCanvas
        places={places}
        focus={focus}
        gpxUrl={gpxUrl}
        className="flex-1 min-h-0"
        onPlaceClick={(i) => {
          if (dayFilter != null && places[i].day !== dayFilter) setDayFilter(null);
          setFocus({ type: 'place', index: i });
          // 卡片列可能因為換了篩選而重新渲染，等一下再捲
          setTimeout(() => scrollCardIntoView(i, true), 30);
        }}
      />

      {/* 底部地點卡片：左右滑換地點（只有 GPX 軌跡、沒有設定地點時就不用） */}
      {visible.length > 0 && (
      <div
        ref={stripRef}
        onScroll={onStripScroll}
        className="trip-card-strip shrink-0 flex gap-3 overflow-x-auto snap-x snap-mandatory px-[11%] py-3 bg-[#faf7f2] border-t border-gray-100"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        {visible.map(({ p, i }) => (
          <div
            key={i}
            data-card={i}
            onClick={() => {
              setFocus({ type: 'place', index: i });
              scrollCardIntoView(i, true);
            }}
            className={`snap-center shrink-0 w-[78%] rounded-xl bg-white p-3.5 shadow-sm ring-1 transition ${
              activeIndex === i ? 'ring-[#ad864c]' : 'ring-black/5'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <span className="trip-pin shrink-0" style={{ '--pin': dayColor(p.day) } as React.CSSProperties}>
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] tracking-wider text-gray-500">Day {p.day}</p>
                <p className="font-semibold text-gray-900 leading-snug truncate">{p.name}</p>
                {p.note && <p className="text-xs text-gray-500 mt-0.5 truncate">{p.note}</p>}
              </div>
            </div>
            <div className="mt-3 flex gap-2 text-xs">
              {p.headingId && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goToSection(p);
                  }}
                  className="flex-1 rounded-full bg-[#3d2a1c] py-1.5 font-semibold text-white"
                >
                  看這一段文章
                </button>
              )}
              <a
                href={googleMapsUrl(p)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="flex-1 rounded-full border border-gray-300 py-1.5 text-center font-semibold text-gray-700"
              >
                Google Maps
              </a>
            </div>
          </div>
        ))}
      </div>
      )}
    </div>,
    document.body,
  );
}

function MapIcon() {
  return (
    <svg viewBox="0 0 20 20" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
      <path d="M2.5 5l5-2 5 2 5-2v12l-5 2-5-2-5 2z" />
      <path d="M7.5 3v12M12.5 5v12" />
    </svg>
  );
}
