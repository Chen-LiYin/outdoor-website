import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// 文章照片放大檢視：點文章裡的照片打開。
// - 換張：左右按鈕、鍵盤方向鍵、手機左右滑（照片沒放大時）
// - 縮放：滑鼠滾輪／觸控板雙指、手機雙指捏合、點兩下（放大 ↔ 還原）、右下角 + − 按鈕
// - 移動：放大後用滑鼠或手指拖曳
// - 關閉：Esc、右上角 ✕、點黑色背景

export interface LightboxImage {
  src: string;
  caption: string;
}

const MIN_SCALE = 1;
const MAX_SCALE = 8;
const DOUBLE_TAP_SCALE = 2.5;

interface View {
  s: number; // 縮放倍率（1 = 剛好塞進畫面）
  x: number; // 往右移多少 px
  y: number; // 往下移多少 px
}
const FIT: View = { s: 1, x: 0, y: 0 };

type Point = { x: number; y: number };

export default function ImageLightbox({
  images,
  index,
  onIndex,
  onClose,
}: {
  images: LightboxImage[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const [entered, setEntered] = useState(false);
  const [view, setViewState] = useState<View>(FIT);
  // 按鈕、點兩下這種「跳一段」的縮放要有動畫；拖曳、捏合時要跟手，不能有動畫
  const [animate, setAnimate] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const viewRef = useRef<View>(FIT);
  const count = images.length;
  const current = images[index];

  // ───────── 縮放、移動的計算 ─────────

  /** 不讓照片被拖到畫面外：放大後最多移到照片邊緣貼齊畫面邊緣 */
  const clamp = (v: View): View => {
    const stage = stageRef.current;
    const img = imgRef.current;
    const s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.s));
    if (!stage || !img) return { s, x: v.x, y: v.y };
    const limitX = Math.max(0, (img.offsetWidth * s - stage.clientWidth) / 2);
    const limitY = Math.max(0, (img.offsetHeight * s - stage.clientHeight) / 2);
    return {
      s,
      x: Math.min(limitX, Math.max(-limitX, v.x)),
      y: Math.min(limitY, Math.max(-limitY, v.y)),
    };
  };

  const setView = (v: View, withAnimation = false) => {
    const next = clamp(v);
    viewRef.current = next;
    setAnimate(withAnimation);
    setViewState(next);
  };

  /** 畫面上的點相對於「照片框正中央」的位置 */
  const fromCenter = (p: Point): Point => {
    const r = stageRef.current!.getBoundingClientRect();
    return { x: p.x - (r.left + r.width / 2), y: p.y - (r.top + r.height / 2) };
  };

  /** 以畫面上某個點為中心縮放到 s（那個點底下的照片內容不會跑掉，跟地圖縮放一樣） */
  const zoomAt = (p: Point, s: number, base = viewRef.current, withAnimation = false) => {
    const c = fromCenter(p);
    const k = Math.min(MAX_SCALE, Math.max(MIN_SCALE, s)) / base.s;
    setView({ s: base.s * k, x: c.x - k * (c.x - base.x), y: c.y - k * (c.y - base.y) }, withAnimation);
  };

  const zoomByButton = (factor: number) => {
    const r = stageRef.current!.getBoundingClientRect();
    zoomAt({ x: r.left + r.width / 2, y: r.top + r.height / 2 }, viewRef.current.s * factor, viewRef.current, true);
  };

  const reset = () => setView(FIT, true);

  const go = (dir: -1 | 1) => {
    if (count < 2) return;
    viewRef.current = FIT;
    setAnimate(false);
    setViewState(FIT);
    onIndex((index + dir + count) % count);
  };

  // ───────── 滑鼠滾輪／觸控板雙指 ─────────
  // 用原生事件並設 passive: false，才能 preventDefault（不然瀏覽器會把整頁放大或捲動）
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      // 觸控板捏合會送 ctrlKey=true 的 wheel，數值比較小，放大一點比較跟手
      const speed = e.ctrlKey ? 0.01 : 0.002;
      zoomAt({ x: e.clientX, y: e.clientY }, viewRef.current.s * Math.exp(-e.deltaY * speed));
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  });

  // ───────── 拖曳、手機捏合、點兩下、左右滑 ─────────
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<{
    start: View;
    startPoint: Point; // 單指：按下的位置
    pinchDist: number; // 雙指：一開始兩指的距離
    pinchMid: Point; // 雙指：一開始兩指的中點
    moved: boolean; // 有沒有拖動（有的話就不是「點一下」）
    onImage: boolean; // 按在照片上還是黑色背景上
  } | null>(null);
  const lastTap = useRef<{ t: number; p: Point } | null>(null);

  const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

  const beginGesture = (onImage: boolean) => {
    const pts = Array.from(pointers.current.values());
    gesture.current = {
      start: viewRef.current,
      startPoint: pts[0],
      pinchDist: pts.length > 1 ? dist(pts[0], pts[1]) : 0,
      pinchMid: pts.length > 1 ? mid(pts[0], pts[1]) : pts[0],
      moved: gesture.current?.moved ?? false,
      onImage,
    };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    // 抓住這根手指／滑鼠：拖到照片框外面也繼續收到移動事件（少數情況瀏覽器不給抓，沒關係，照樣處理）
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) gesture.current = null;
    beginGesture(e.target === imgRef.current || (gesture.current?.onImage ?? false));
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g) return;
    const pts = Array.from(pointers.current.values());

    if (pts.length >= 2) {
      // 雙指：照著兩指距離縮放，兩指中點跟著移動
      g.moved = true;
      const m = mid(pts[0], pts[1]);
      const s = g.start.s * (dist(pts[0], pts[1]) / g.pinchDist);
      const c0 = fromCenter(g.pinchMid);
      const c1 = fromCenter(m);
      const k = Math.min(MAX_SCALE, Math.max(MIN_SCALE, s)) / g.start.s;
      setView({ s: g.start.s * k, x: c1.x - k * (c0.x - g.start.x), y: c1.y - k * (c0.y - g.start.y) });
      return;
    }

    const dx = e.clientX - g.startPoint.x;
    const dy = e.clientY - g.startPoint.y;
    if (Math.hypot(dx, dy) > 6) g.moved = true;
    // 單指／滑鼠：放大時拖曳移動照片；沒放大時是左右滑換張（放開時再判斷）
    if (g.start.s > 1) setView({ s: g.start.s, x: g.start.x + dx, y: g.start.y + dy });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const g = gesture.current;
    const wasSingle = pointers.current.size === 1;
    pointers.current.delete(e.pointerId);
    // 雙指放開一指後，剩下那一指接著拖曳，要從現在的位置重新開始算
    if (pointers.current.size > 0) {
      beginGesture(g?.onImage ?? false);
      return;
    }
    if (!g || !wasSingle) return;

    const p = { x: e.clientX, y: e.clientY };
    const dx = p.x - g.startPoint.x;
    const dy = p.y - g.startPoint.y;

    // 沒放大時左右滑：換張
    if (g.moved && g.start.s === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      go(dx < 0 ? 1 : -1);
      return;
    }
    if (g.moved) return;

    // 點兩下：沒放大就放大到那個位置，已經放大就還原
    const now = Date.now();
    if (lastTap.current && now - lastTap.current.t < 300 && dist(lastTap.current.p, p) < 30) {
      lastTap.current = null;
      if (viewRef.current.s > 1.01) reset();
      else zoomAt(p, DOUBLE_TAP_SCALE, viewRef.current, true);
      return;
    }
    lastTap.current = { t: now, p };

    // 點一下黑色背景：關閉（等一下確認不是點兩下的第一下）
    if (!g.onImage) {
      setTimeout(() => {
        if (lastTap.current?.t === now) onClose();
      }, 300);
    }
  };

  const onPointerCancel = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) gesture.current = null;
  };

  // ───────── 開關、鍵盤、預先載入 ─────────

  useEffect(() => {
    requestAnimationFrame(() => setEntered(true));
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === '+' || e.key === '=') zoomByButton(1.5);
      else if (e.key === '-') zoomByButton(1 / 1.5);
      else if (e.key === '0') reset();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // 視窗大小改變（手機轉橫向）時，重新檢查有沒有被拖到畫面外
  useEffect(() => {
    const onResize = () => setView(viewRef.current);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  });

  // 先把前後兩張載入，切換時不用等
  useEffect(() => {
    [index - 1, index + 1].forEach((i) => {
      const img = images[(i + count) % count];
      if (img) new Image().src = img.src;
    });
  }, [index, images, count]);

  if (!current) return null;
  const zoomed = view.s > 1.01;

  const roundButton =
    'flex h-10 w-10 items-center justify-center rounded-full bg-white/10 p-0 text-white hover:bg-white/20 disabled:opacity-30';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="照片檢視"
      className={`fixed inset-0 z-[70] flex flex-col bg-[#0b0b0b] transition-opacity duration-200 ${
        entered ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* 上方：第幾張、關閉 */}
      <div className="flex h-14 shrink-0 items-center justify-between px-4 text-sm text-white/80">
        <span className="tabular-nums">{count > 1 ? `${index + 1} / ${count}` : ''}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="關閉"
          className="flex h-10 w-10 items-center justify-center rounded-full p-0 text-white hover:bg-white/10"
        >
          <svg viewBox="0 0 20 20" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      </div>

      {/* 照片區：所有縮放、拖曳的手勢都在這裡處理。touch-action: none 讓瀏覽器不要自己縮放整頁 */}
      <div
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        className={`relative flex min-h-0 flex-1 touch-none items-center justify-center overflow-hidden px-2 sm:px-16 ${
          zoomed ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          key={current.src}
          src={current.src}
          alt={current.caption}
          draggable={false}
          className={`max-h-full max-w-full select-none object-contain ${zoomed ? '' : 'cursor-zoom-in'}`}
          style={{
            transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.s})`,
            transition: animate ? 'transform 0.25s ease-out' : 'none',
            willChange: 'transform',
          }}
        />
      </div>

      {/* 左右切換（電腦版按鈕；手機用滑的）。放大時藏起來，避免拖曳時誤按 */}
      {count > 1 && !zoomed && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="上一張"
            className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 p-0 text-white hover:bg-white/20 sm:flex"
          >
            <svg viewBox="0 0 20 20" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12.5 4.5L7 10l5.5 5.5" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="下一張"
            className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 p-0 text-white hover:bg-white/20 sm:flex"
          >
            <svg viewBox="0 0 20 20" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7.5 4.5L13 10l-5.5 5.5" />
            </svg>
          </button>
        </>
      )}

      {/* 下方：照片說明＋縮放按鈕 */}
      <div
        className="flex shrink-0 items-center gap-3 px-4 pt-3"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))', minHeight: '3.5rem' }}
      >
        <p className="min-w-0 flex-1 text-sm leading-relaxed text-white/90">
          {current.caption}
          <span className="ml-2 hidden text-xs text-white/40 md:inline">
            滾輪或雙指縮放・拖曳移動・點兩下放大／還原
          </span>
        </p>
        <div className="flex shrink-0 items-center gap-1.5">
          <button type="button" onClick={() => zoomByButton(1 / 1.5)} disabled={!zoomed} aria-label="縮小" className={roundButton}>
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M5 10h10" />
            </svg>
          </button>
          <button
            type="button"
            onClick={reset}
            disabled={!zoomed}
            aria-label="還原大小"
            title="還原大小"
            className="h-10 min-w-[3.5rem] rounded-full px-2 text-xs tabular-nums text-white/80 hover:bg-white/10 disabled:hover:bg-transparent"
          >
            {Math.round(view.s * 100)}%
          </button>
          <button type="button" onClick={() => zoomByButton(1.5)} disabled={view.s >= MAX_SCALE} aria-label="放大" className={roundButton}>
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M5 10h10M10 5v10" />
            </svg>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
