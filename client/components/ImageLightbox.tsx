import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// 文章照片放大檢視：點文章裡的照片打開，可以左右切換（按鈕、鍵盤方向鍵、手機左右滑），
// 點一下照片放大看細節（放大後可以拖曳／捲動），Esc 或點黑色背景關閉

export interface LightboxImage {
  src: string;
  caption: string;
}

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
  const [zoomed, setZoomed] = useState(false);
  const [entered, setEntered] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const count = images.length;
  const current = images[index];

  const go = (dir: -1 | 1) => {
    if (count < 2) return;
    setZoomed(false);
    onIndex((index + dir + count) % count);
  };

  // 打開時淡入；鎖住後面文章的捲動；鍵盤操作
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
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // 先把前後兩張載入，切換時不用等
  useEffect(() => {
    [index - 1, index + 1].forEach((i) => {
      const img = images[(i + count) % count];
      if (img) new Image().src = img.src;
    });
  }, [index, images, count]);

  // 點照片：切換放大。放大時捲到剛剛點的那個位置，不然會一直停在左上角
  const toggleZoom = (e: React.MouseEvent<HTMLImageElement>) => {
    e.stopPropagation();
    const img = imgRef.current;
    if (!img) return;
    if (zoomed) {
      setZoomed(false);
      return;
    }
    const rect = img.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    setZoomed(true);
    requestAnimationFrame(() => {
      const box = scrollerRef.current;
      const big = imgRef.current;
      if (!box || !big) return;
      box.scrollLeft = rx * big.offsetWidth - box.clientWidth / 2;
      box.scrollTop = ry * big.offsetHeight - box.clientHeight / 2;
    });
  };

  // 手機左右滑換張（放大時手指是用來拖曳照片的，不換張）
  const onTouchStart = (e: React.TouchEvent) => {
    if (zoomed || e.touches.length !== 1) return (touchStart.current = null);
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  };

  if (!current) return null;

  // 放大的寬度：照片原始寬度，但至少是畫面的 2 倍（手機上原圖可能還沒畫面寬的 2 倍）
  const zoomWidth =
    typeof window !== 'undefined'
      ? Math.max(imgRef.current?.naturalWidth ?? 0, window.innerWidth * 2)
      : undefined;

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

      {/* 照片：點黑色背景關閉，點照片放大／縮回 */}
      <div
        ref={scrollerRef}
        onClick={onClose}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className={`relative min-h-0 flex-1 ${zoomed ? 'overflow-auto' : 'flex items-center justify-center overflow-hidden px-2 sm:px-16'}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          key={current.src}
          src={current.src}
          alt={current.caption}
          onClick={toggleZoom}
          draggable={false}
          className={
            zoomed
              ? 'max-w-none cursor-zoom-out select-none'
              : 'max-h-full max-w-full cursor-zoom-in select-none object-contain'
          }
          style={zoomed ? { width: zoomWidth, height: 'auto' } : undefined}
        />
      </div>

      {/* 左右切換（電腦版按鈕；手機用滑的） */}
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

      {/* 照片說明 */}
      <div
        className="shrink-0 px-4 pt-3 text-center text-sm leading-relaxed text-white/90"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))', minHeight: '3rem' }}
      >
        {current.caption}
        {!zoomed && <span className="ml-2 hidden text-xs text-white/40 sm:inline">點照片可以放大</span>}
      </div>
    </div>,
    document.body,
  );
}
