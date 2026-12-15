// 頁面角落的線條裝飾：山林（山稜線、等高線、鞋印、熊掌印、小溪、松樹）、歐洲（岩峰、飛機、松針、指北針）、海洋（海浪、魚、氣泡、海草）
// - 全部是 SVG 線條、網站的金棕色、低透明度，放在內容的「後面」（不會擋住點擊、不會被螢幕閱讀器讀到）
// - 每一頁的組合不一樣，設定在最下面的 DECOR_BY_PAGE
// - 文章頁依文章標籤換主題，只在大螢幕的左右空白處顯示，不會出現在內文後面
import type { CSSProperties, ReactNode } from 'react';

const COLOR = '#ad864c';

// ---------- 圖案 ----------

// 山稜線（跟首頁「關於我」標語上面那條同一種風格），後面再疊一條比較淡的遠山
function Ridge() {
  return (
    <svg viewBox="0 0 570 110" fill="none" stroke={COLOR} strokeLinejoin="round" strokeLinecap="round">
      <path
        d="M0 104 L60 80 L110 88 L170 58 L215 72 L262 46 L320 80 L372 66 L430 90 L500 84 L570 104"
        strokeWidth="1.2"
        opacity="0.45"
      />
      <path
        d="M0 97 L88 47 L123 66 L196 9 L253 55 L288 36 L360 86 L407 63 L458 78 L568 97"
        strokeWidth="1.8"
      />
    </svg>
  );
}

// 等高線：一圈一圈不規則的同心線，用程式算出來（每次都一樣，不會因為重新整理而改變）
function contourPath(cx: number, cy: number, r: number, seed: number, i: number) {
  const N = 28;
  const pts: [number, number][] = [];
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2;
    const rr =
      r *
      (1 +
        0.13 * Math.sin(3 * a + seed + i * 0.45) +
        0.07 * Math.sin(5 * a + seed * 2.1 - i * 0.3));
    pts.push([cx + rr * Math.cos(a) * 1.35, cy + rr * Math.sin(a)]);
  }
  // Catmull-Rom 轉成平滑的貝茲曲線
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let k = 0; k < N; k++) {
    const p0 = pts[(k - 1 + N) % N];
    const p1 = pts[k];
    const p2 = pts[(k + 1) % N];
    const p3 = pts[(k + 2) % N];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d + 'Z';
}

function Contours({ seed = 1 }: { seed?: number }) {
  const rings = [0, 1, 2, 3, 4, 5, 6];
  return (
    <svg viewBox="0 0 400 300" fill="none" stroke={COLOR} strokeWidth="1.1">
      {rings.map((i) => (
        <path
          key={i}
          d={contourPath(200 + i * 4, 150 - i * 3, 120 - i * 17, seed, i)}
          // 每五條畫一條粗一點的「計曲線」，跟真的地形圖一樣
          strokeWidth={i % 3 === 0 ? 1.6 : 1}
        />
      ))}
    </svg>
  );
}

// 一串登山鞋印，沿著一條彎彎的路往前走，越遠越淡
// 鞋底輪廓：前掌寬、中間腳弓收窄、後跟圓（腳尖朝上 = -y 方向）
const BOOT =
  'M0 -17 C6.5 -17 8.5 -11 8 -4.5 C7.6 0.5 5.6 2.6 4.8 4.6 C4.6 5.6 5.2 6.4 5.8 7.6 C7 10.4 6.6 15 3.4 17 C1.4 18.2 -1.4 18.2 -3.4 17 C-6.6 15 -7 10.4 -5.8 7.6 C-5.2 6.4 -4.6 5.6 -4.8 4.6 C-5.6 2.6 -7.6 0.5 -8 -4.5 C-8.5 -11 -6.5 -17 0 -17 Z';
// 鞋底的紋路（幾條橫線），讓它一看就是登山鞋
const LUGS = 'M-5 -11 H5 M-6.2 -6 H6.2 M-5.4 -1 H5.4 M-3.6 10 H3.6 M-4 14 H4';

function trailPoint(t: number) {
  return {
    x: 24 + t * 300,
    y: 232 - t * 170 + Math.sin(t * Math.PI * 1.3) * 34,
  };
}

function Footprints() {
  const N = 8;
  const steps = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1);
    const p = trailPoint(t);
    const q = trailPoint(Math.min(1, t + 0.01));
    const r = trailPoint(Math.max(0, t - 0.01));
    const dir = Math.atan2(q.y - r.y, q.x - r.x); // 前進方向（弧度）
    const side = i % 2 === 0 ? 1 : -1; // 左右腳交錯
    // 左右腳往路線兩側各偏 9 單位，腳尖稍微朝外 8 度
    const nx = -Math.sin(dir) * 9 * side;
    const ny = Math.cos(dir) * 9 * side;
    const rot = (dir * 180) / Math.PI + 90 + side * 8;
    return { x: p.x + nx, y: p.y + ny, rot, mirror: side, opacity: 1 - t * 0.65 };
  });
  return (
    <svg viewBox="0 0 360 260" fill="none" stroke={COLOR} strokeWidth="1.2" strokeLinejoin="round">
      {steps.map((s, i) => (
        <g
          key={i}
          transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${s.rot.toFixed(1)}) scale(${s.mirror} 1)`}
          opacity={s.opacity}
        >
          <path d={BOOT} />
          <path d={LUGS} strokeWidth="0.9" opacity="0.7" />
        </g>
      ))}
    </svg>
  );
}

// 幾棵線條松樹
function Pines() {
  const tree = (x: number, s: number, key: number) => (
    <g key={key} transform={`translate(${x} ${120 - 120 * s}) scale(${s})`}>
      <path d="M30 0 L44 26 H37 L50 50 H41 L56 78 H4 L19 50 H10 L23 26 H16 Z" />
      <path d="M30 78 V100" />
    </g>
  );
  return (
    <svg viewBox="0 0 220 125" fill="none" stroke={COLOR} strokeWidth="1.4" strokeLinejoin="round">
      {tree(0, 0.78, 1)}
      {tree(48, 1, 2)}
      {tree(110, 0.66, 3)}
      {tree(150, 0.88, 4)}
      <path d="M0 120 H220" strokeWidth="1" opacity="0.6" />
    </svg>
  );
}

// 多洛米蒂那種一根一根的石灰岩尖峰
function Peaks() {
  return (
    <svg viewBox="0 0 320 150" fill="none" stroke={COLOR} strokeLinejoin="round" strokeLinecap="round">
      <path
        d="M0 146 L46 108 L62 72 L70 88 L84 34 L94 64 L106 20 L118 62 L130 46 L146 96 L170 78 L196 112 L232 96 L270 128 L320 146"
        strokeWidth="1.8"
      />
      {/* 岩壁上的幾道陰影線 */}
      <path d="M84 34 L80 70 M106 20 L101 58 M130 46 L127 74" strokeWidth="1" opacity="0.5" />
    </svg>
  );
}

// 指北針
function Compass() {
  return (
    <svg viewBox="0 0 120 120" fill="none" stroke={COLOR} strokeWidth="1.2">
      <circle cx="60" cy="60" r="46" />
      <circle cx="60" cy="60" r="40" opacity="0.5" />
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const long = i % 4 === 0;
        const r1 = long ? 32 : 36;
        return (
          <line
            key={i}
            x1={60 + Math.sin(a) * r1}
            y1={60 - Math.cos(a) * r1}
            x2={60 + Math.sin(a) * 40}
            y2={60 - Math.cos(a) * 40}
            strokeWidth={long ? 1.4 : 0.8}
          />
        );
      })}
      <path d="M60 24 L67 60 L60 96 L53 60 Z" />
      <path d="M60 24 L67 60 H53 Z" fill={COLOR} />
      <text x="60" y="13" textAnchor="middle" fontSize="11" fill={COLOR} stroke="none" fontFamily="'Noto Serif TC', serif">
        N
      </text>
    </svg>
  );
}

// 動物腳印（台灣黑熊）：大肉墊＋五個腳趾，沿著路線交錯走過去，越遠越淡
const PAW_PAD = 'M0 -1 C6.5 -1 9 4 8 8.5 C7 12.5 3.5 13 0 12 C-3.5 13 -7 12.5 -8 8.5 C-9 4 -6.5 -1 0 -1 Z';
function Paws() {
  const N = 7;
  return (
    <svg viewBox="0 0 300 220" fill={COLOR} stroke="none">
      {Array.from({ length: N }, (_, i) => {
        const t = i / (N - 1);
        const x = 30 + t * 240;
        const y = 190 - t * 160 + Math.sin(t * Math.PI) * 26;
        const side = i % 2 === 0 ? 1 : -1;
        const rot = -55 + side * 6;
        return (
          <g
            key={i}
            transform={`translate(${(x + side * 9).toFixed(1)} ${(y + side * 6).toFixed(1)}) rotate(${rot})`}
            opacity={1 - t * 0.6}
          >
            <path d={PAW_PAD} />
            {[-8.5, -4.2, 0, 4.2, 8.5].map((tx, k) => (
              <ellipse key={k} cx={tx} cy={-6 - (k === 0 || k === 4 ? 0 : 2.5)} rx="2.2" ry="2.8" />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

// 小溪：幾條平行流動的曲線，中間有幾顆溪石
function Stream() {
  const line = (dy: number, amp: number, w: number, o: number, key: number) => (
    <path
      key={key}
      d={`M0 ${60 + dy} C50 ${60 + dy - amp} 90 ${60 + dy + amp} 140 ${60 + dy} S230 ${60 + dy - amp} 280 ${60 + dy} S360 ${60 + dy + amp} 400 ${60 + dy}`}
      strokeWidth={w}
      opacity={o}
    />
  );
  return (
    <svg viewBox="0 0 400 120" fill="none" stroke={COLOR} strokeLinecap="round">
      {line(-22, 14, 1, 0.5, 1)}
      {line(-8, 18, 1.6, 1, 2)}
      {line(6, 16, 1.2, 0.8, 3)}
      {line(20, 12, 1, 0.5, 4)}
      <ellipse cx="120" cy="88" rx="9" ry="5" strokeWidth="1.2" />
      <ellipse cx="136" cy="94" rx="5" ry="3" strokeWidth="1" />
      <ellipse cx="300" cy="32" rx="7" ry="4" strokeWidth="1.1" />
    </svg>
  );
}

// 飛機＋虛線航線（繞一個小圈），歐洲行用
function Plane() {
  return (
    <svg viewBox="0 0 300 160" fill="none" stroke={COLOR} strokeLinecap="round" strokeLinejoin="round">
      <path
        d="M10 150 C60 140 70 90 110 92 C150 94 140 130 115 126 C92 122 100 70 160 56 C200 46 230 44 250 36"
        strokeWidth="1.3"
        strokeDasharray="5 7"
      />
      {/* 飛機（機頭朝右上） */}
      <g transform="translate(268 30) rotate(-18)">
        <path
          d="M-22 0 L14 0 C19 0 22 -1.5 22 -3 C22 -4.5 19 -6 14 -6 L-22 -6 L-28 -14 L-33 -14 L-29 -3 L-33 8 L-28 8 Z"
          strokeWidth="1.5"
          transform="translate(0 3)"
        />
        <path d="M-2 -3 L-14 -22 L-7 -22 L10 -3 M-2 3 L-14 22 L-7 22 L10 3" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

// 松針枝＋一顆松果，歐洲（阿爾卑斯）的森林感
function PineSprig() {
  const needles = Array.from({ length: 18 }, (_, i) => {
    const t = i / 17;
    const x = 20 + t * 200;
    const y = 120 - t * 70 - Math.sin(t * Math.PI) * 20;
    const len = 26 - t * 10;
    return (
      <g key={i}>
        <path d={`M${x} ${y} l${(-len * 0.35).toFixed(1)} ${(-len).toFixed(1)}`} />
        <path d={`M${x} ${y} l${(len * 0.55).toFixed(1)} ${(-len * 0.85).toFixed(1)}`} />
        <path d={`M${x} ${y} l${(len * 0.2).toFixed(1)} ${(len * 0.9).toFixed(1)}`} opacity="0.7" />
      </g>
    );
  });
  return (
    <svg viewBox="0 0 260 160" fill="none" stroke={COLOR} strokeWidth="1.1" strokeLinecap="round">
      <path d="M14 126 C80 110 150 80 228 46" strokeWidth="1.8" />
      {needles}
      {/* 松果 */}
      <g transform="translate(70 140) rotate(-20)">
        <ellipse cx="0" cy="0" rx="9" ry="14" strokeWidth="1.3" />
        <path d="M-8 -5 L8 2 M-8 3 L8 -4 M-6 9 L6 -10 M-6 -10 L6 9" strokeWidth="0.8" opacity="0.7" />
      </g>
    </svg>
  );
}

// ---- 潛水主題 ----

// 海浪：一排一排的弧線
function Waves() {
  const row = (y: number, o: number, key: number, shift = 0) => (
    <path
      key={key}
      d={Array.from({ length: 7 }, (_, i) => {
        const x = shift + i * 56;
        return `${i === 0 ? `M${x} ${y}` : ''} q14 -14 28 0 t28 0`;
      }).join(' ')}
      opacity={o}
    />
  );
  return (
    <svg viewBox="0 0 400 110" fill="none" stroke={COLOR} strokeWidth="1.4" strokeLinecap="round">
      {row(30, 1, 1)}
      {row(60, 0.7, 2, -28)}
      {row(90, 0.45, 3)}
    </svg>
  );
}

// 一小群魚
function Fishes() {
  const fish = (x: number, y: number, s: number, key: number) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0 C10 -10 30 -10 40 0 C30 10 10 10 0 0 Z M40 0 L52 -9 L50 0 L52 9 Z" />
      <circle cx="9" cy="-1.5" r="1.4" fill={COLOR} />
      <path d="M18 -6 C21 -2 21 2 18 6" opacity="0.6" />
    </g>
  );
  return (
    <svg viewBox="0 0 260 150" fill="none" stroke={COLOR} strokeWidth="1.3" strokeLinejoin="round">
      {fish(20, 40, 1, 1)}
      {fish(110, 22, 0.75, 2)}
      {fish(80, 90, 0.85, 3)}
      {fish(170, 70, 0.6, 4)}
      {fish(150, 120, 0.5, 5)}
    </svg>
  );
}

// 往上冒的氣泡
function Bubbles() {
  const list = [
    [40, 210, 10], [58, 170, 6], [36, 140, 8], [62, 108, 4], [44, 80, 7],
    [70, 52, 3.5], [50, 26, 5], [90, 190, 4], [96, 130, 6], [84, 90, 3],
  ];
  return (
    <svg viewBox="0 0 130 230" fill="none" stroke={COLOR} strokeWidth="1.2">
      {list.map(([x, y, r], i) => (
        <g key={i} opacity={0.5 + (y / 230) * 0.5}>
          <circle cx={x} cy={y} r={r} />
          {r > 5 && <path d={`M${x - r * 0.5} ${y - r * 0.2} a${r * 0.55} ${r * 0.55} 0 0 1 ${r * 0.4} ${-r * 0.4}`} opacity="0.7" />}
        </g>
      ))}
    </svg>
  );
}

// 海草，在海底輕輕擺動的樣子
function Seaweed() {
  const strand = (x: number, h: number, bend: number, key: number) => (
    <path
      key={key}
      d={`M${x} 160 C${x + bend} ${160 - h * 0.3} ${x - bend} ${160 - h * 0.6} ${x + bend * 0.6} ${160 - h}`}
    />
  );
  return (
    <svg viewBox="0 0 200 165" fill="none" stroke={COLOR} strokeWidth="1.6" strokeLinecap="round">
      {strand(30, 120, 14, 1)}
      {strand(48, 90, -12, 2)}
      {strand(66, 140, 16, 3)}
      {strand(120, 100, -14, 4)}
      {strand(140, 70, 10, 5)}
      <path d="M0 160 H200" strokeWidth="1" opacity="0.6" />
      <ellipse cx="96" cy="156" rx="12" ry="4" strokeWidth="1" opacity="0.7" />
    </svg>
  );
}

// ---------- 擺放位置 ----------

type Item = {
  art: ReactNode;
  // Tailwind class：位置、大小、在哪些螢幕尺寸顯示
  className: string;
  opacity: number;
};

const ridge = <Ridge />;
const peaks = <Peaks />;
const pines = <Pines />;
const footprints = <Footprints />;
const compass = <Compass />;
const contoursA = <Contours seed={1} />;
const contoursB = <Contours seed={4} />;
const paws = <Paws />;
const stream = <Stream />;
const plane = <Plane />;
const pineSprig = <PineSprig />;
const waves = <Waves />;
const fishes = <Fishes />;
const bubbles = <Bubbles />;
const seaweed = <Seaweed />;

// 每一頁的裝飾組合（key 是 router.pathname）；沒列到的頁面就沒有裝飾
const DECOR_BY_PAGE: Record<string, Item[]> = {
  // 首頁：上面是輪播，裝飾放在「關於我」兩側的空白和頁尾上方
  '/': [
    { art: contoursA, className: 'hidden xl:block top-[34%] -right-28 w-[22rem]', opacity: 0.22 },
    { art: footprints, className: 'hidden xl:block top-[48%] -left-6 w-72', opacity: 0.18 },
    { art: ridge, className: 'bottom-2 left-0 w-64 md:w-[28rem]', opacity: 0.4 },
  ],
  '/RecordPage/RecordPage': [
    { art: contoursA, className: '-top-10 -left-24 w-56 md:w-80', opacity: 0.2 },
    { art: ridge, className: 'top-4 right-2 w-32 md:w-60', opacity: 0.35 },
    { art: footprints, className: 'bottom-0 right-0 w-44 md:w-80', opacity: 0.18 },
  ],
  '/EuropePage/EuropePage': [
    { art: peaks, className: 'top-2 left-2 w-32 md:w-64', opacity: 0.35 },
    { art: compass, className: 'top-3 right-3 w-16 md:w-24', opacity: 0.3 },
    { art: contoursB, className: '-bottom-16 -left-20 w-56 md:w-80', opacity: 0.18 },
  ],
  '/DiaryPage/DiaryPage': [
    { art: pines, className: 'top-3 left-3 w-28 md:w-48', opacity: 0.3 },
    { art: footprints, className: 'top-0 right-0 w-40 md:w-72', opacity: 0.2 },
    { art: ridge, className: 'bottom-2 right-0 w-56 md:w-[26rem]', opacity: 0.35 },
  ],
  '/VedioPage/VedioPage': [
    { art: ridge, className: 'top-4 left-2 w-36 md:w-64', opacity: 0.35 },
    { art: contoursB, className: '-top-12 -right-24 w-56 md:w-80', opacity: 0.2 },
    { art: pines, className: 'bottom-2 left-4 w-32 md:w-52', opacity: 0.28 },
  ],
  '/QAPage/QAPage': [
    { art: compass, className: 'top-3 left-3 w-16 md:w-24', opacity: 0.3 },
    { art: contoursA, className: '-top-10 -right-24 w-56 md:w-80', opacity: 0.18 },
    { art: ridge, className: 'bottom-2 right-0 w-56 md:w-[26rem]', opacity: 0.35 },
  ],
  '/DivingPage/DivingPage': [
    { art: waves, className: 'top-4 left-0 w-40 md:w-72', opacity: 0.3 },
    { art: bubbles, className: 'top-2 right-6 w-12 md:w-20', opacity: 0.35 },
    { art: fishes, className: 'bottom-2 right-4 w-40 md:w-64', opacity: 0.28 },
    { art: seaweed, className: 'bottom-0 left-4 w-28 md:w-44', opacity: 0.28 },
  ],
};

// 文章頁：依文章的標籤換主題（有 diving 標籤 → 海洋、有 europe → 歐洲、其他 → 山林）
// 內文欄寬 1000px，裝飾只放在大螢幕（1280px 以上）左右兩邊的空白處，上下交錯排，不會出現在內文後面
// 1280px 時兩側空白約 140px，裝飾寬 176px、往外推 24px，剛好不會碰到內文；更寬的螢幕再放大
const L = 'hidden xl:block -left-6 w-44 2xl:w-60 2xl:left-4';
const R = 'hidden xl:block -right-6 w-44 2xl:w-60 2xl:right-4';
const ARTICLE_DECOR: Record<ArticleTheme, Item[]> = {
  mountain: [
    { art: contoursB, className: `${L} top-[4%]`, opacity: 0.2 },
    { art: footprints, className: `${R} top-[22%]`, opacity: 0.2 },
    { art: stream, className: `${L} top-[42%]`, opacity: 0.25 },
    { art: paws, className: `${R} top-[60%]`, opacity: 0.2 },
    { art: ridge, className: `${L} top-[80%]`, opacity: 0.3 },
  ],
  europe: [
    { art: plane, className: `${L} top-[4%]`, opacity: 0.28 },
    { art: pineSprig, className: `${R} top-[22%]`, opacity: 0.25 },
    { art: peaks, className: `${L} top-[42%]`, opacity: 0.28 },
    { art: compass, className: `${R} top-[60%] !w-24 2xl:!w-32`, opacity: 0.25 },
    { art: pineSprig, className: `${L} top-[80%] -scale-x-100`, opacity: 0.22 },
  ],
  diving: [
    { art: waves, className: `${L} top-[4%]`, opacity: 0.28 },
    { art: bubbles, className: `${R} top-[20%] !w-16 2xl:!w-20`, opacity: 0.3 },
    { art: fishes, className: `${L} top-[40%]`, opacity: 0.25 },
    { art: seaweed, className: `${R} top-[60%]`, opacity: 0.25 },
    { art: waves, className: `${L} top-[80%]`, opacity: 0.22 },
  ],
};

export type ArticleTheme = 'mountain' | 'europe' | 'diving';

export function articleTheme(tags: string[] | undefined): ArticleTheme {
  if (tags?.includes('diving')) return 'diving';
  if (tags?.includes('europe')) return 'europe';
  return 'mountain';
}

export default function PageDecor({ pathname, theme }: { pathname: string; theme?: ArticleTheme }) {
  const items = pathname === '/ArticleDetail/[id]' || pathname === '/posts/[slug]' ? ARTICLE_DECOR[theme ?? 'mountain'] : DECOR_BY_PAGE[pathname];
  if (!items) return null;
  return (
    <div aria-hidden className="pointer-events-none select-none absolute inset-0 -z-10 overflow-hidden">
      {items.map((item, i) => (
        <div
          key={i}
          className={`absolute ${item.className}`}
          style={{ opacity: item.opacity } as CSSProperties}
        >
          {item.art}
        </div>
      ))}
    </div>
  );
}
