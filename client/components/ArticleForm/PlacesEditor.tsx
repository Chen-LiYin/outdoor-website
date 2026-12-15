import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import type { Map as LeafletMap, LayerGroup } from 'leaflet';
import { MapPlace, dayColor, dayOfHeading, dayRoutes, googleMapsUrl } from '../../lib/articlePlaces';
import { ParsedGpx, GpxWaypoint, formatGpxTime, loadGpx, parseGpx } from '../../lib/gpx';
import { geocode, GeocodeResult } from '../../lib/api';

// 後台「文章地圖」：搜尋地名或在地圖上點一下新增地點，拖曳圖釘微調位置，
// 設定第幾天、綁在文章哪個標題底下。存文章時一起存進資料庫

interface Props {
  places: MapPlace[];
  onChange: (places: MapPlace[]) => void;
  contentHtml: string; // 文章內文，用來列出可以綁定的標題
  // 文章的 GPX：已經上傳的網址，或剛選好、還沒上傳的檔案。有的話可以直接從航點匯入地點
  gpx?: File | string | null;
}

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

// 依天數排序（同一天維持原本順序）：陣列順序就是前台地圖上的編號，路線也照這個順序連
function sortByDay(list: MapPlace[]) {
  return list
    .map((p, i) => ({ p, i }))
    .sort((a, b) => a.p.day - b.p.day || a.i - b.i)
    .map(({ p }) => p);
}

// 從文章內文列出 h1~h3 標題（只在瀏覽器算，伺服器端沒有 DOMParser；
// 用 effect 而不是直接在渲染時算，伺服器和瀏覽器第一次畫出來的內容才會一致）
function useHeadings(html: string) {
  const [headings, setHeadings] = useState<{ level: number; text: string }[]>([]);
  useEffect(() => {
    if (!html) return setHeadings([]);
    const doc = new DOMParser().parseFromString(html, 'text/html');
    setHeadings(
      Array.from(doc.querySelectorAll('h1, h2, h3'))
        .map((h) => ({ level: Number(h.tagName[1]), text: (h.textContent ?? '').trim() }))
        .filter((h) => h.text),
    );
  }, [html]);
  return headings;
}

export default function PlacesEditor({ places, onChange, contentHtml, gpx }: Props) {
  const headings = useHeadings(contentHtml);
  const gpxData = useGpx(gpx);
  const [showGpx, setShowGpx] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [addDay, setAddDay] = useState(1);
  const [pickMode, setPickMode] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodeResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const maxDay = Math.max(1, ...places.map((p) => p.day));
  const dayOptions = Array.from({ length: maxDay + 1 }, (_, i) => i + 1);

  // 用 ref 讓 Leaflet 的事件（只綁一次）拿得到最新的資料
  const latest = useRef({ places, onChange, pickMode, addDay });
  latest.current = { places, onChange, pickMode, addDay };

  const update = (next: MapPlace[]) => onChange(sortByDay(next));

  const addPlace = (p: Omit<MapPlace, 'day'> & { day?: number }) => {
    const { places: cur, addDay } = latest.current;
    const day = p.day ?? addDay;
    const next = sortByDay([...cur, { ...p, day }]);
    latest.current.onChange(next);
    // 新的地點排在那一天的最後面，選起來讓地圖移過去
    const idx = next.lastIndexOf(next.filter((x) => x.day === day).pop()!);
    setSelected(idx);
    setPickMode(false);
  };

  const patch = (i: number, changes: Partial<MapPlace>) => {
    const changed = { ...places[i], ...changes };
    const next = sortByDay(places.map((p, j) => (j === i ? changed : p)));
    onChange(next);
    // 改了天數會重新排序，選取要跟著這個地點走
    if (changes.day !== undefined) setSelected(next.indexOf(changed));
  };

  const remove = (i: number) => {
    update(places.filter((_, j) => j !== i));
    setSelected(null);
  };

  // 同一天裡面往上／往下移（不同天的順序由天數決定）
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= places.length || places[j].day !== places[i].day) return;
    const next = [...places];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
    setSelected(j);
  };

  const runSearch = async () => {
    const q = query.trim();
    if (!q) return;
    setSearching(true);
    setSearchError('');
    try {
      setResults(await geocode(q));
    } catch (err: any) {
      setSearchError(err.message);
      setResults(null);
    } finally {
      setSearching(false);
    }
  };

  // ───────── 地圖 ─────────
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const layerRef = useRef<LayerGroup | null>(null);
  const LRef = useRef<any>(null);
  const fittedRef = useRef(false);
  const gpxLayerRef = useRef<LayerGroup | null>(null);
  const gpxRef = useRef(gpxData);
  gpxRef.current = gpxData;

  // GPX 軌跡畫在最底下當參考（淡淡的），方便對照地點放在路線的哪裡
  const drawGpx = () => {
    const L = LRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    gpxLayerRef.current?.remove();
    gpxLayerRef.current = null;
    const g = gpxRef.current;
    if (!g) return;
    const layer = L.layerGroup().addTo(map);
    g.tracks.forEach((t) =>
      L.polyline(t.segments, { color: dayColor(t.day), weight: 3, opacity: 0.55, interactive: false }).addTo(layer),
    );
    gpxLayerRef.current = layer;
    // 還沒有任何地點時，先把畫面移到軌跡
    const bounds = L.featureGroup(layer.getLayers()).getBounds();
    if (!latest.current.places.length && bounds.isValid()) map.fitBounds(bounds, { padding: [20, 20] });
  };
  useEffect(drawGpx, [gpxData]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let cancelled = false;
    import('leaflet').then((mod) => {
      const L = (mod as any).default ?? mod;
      if (cancelled || !elRef.current || mapRef.current) return;
      LRef.current = L;
      const map = L.map(elRef.current, { scrollWheelZoom: true, zoomSnap: 0.5 });
      L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 19 }).addTo(map);
      map.setView([23.7, 121], 7); // 沒有地點時先顯示台灣
      layerRef.current = L.layerGroup().addTo(map);
      map.on('click', (e: any) => {
        if (!latest.current.pickMode) return;
        addPlace({ name: '新地點', lat: round(e.latlng.lat), lng: round(e.latlng.lng) });
      });
      mapRef.current = map;
      draw();
      drawGpx();
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 地點有變動就重畫圖釘和路線（地點不多，整組重畫最簡單也不會慢）
  function draw() {
    const L = LRef.current;
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!L || !map || !layer) return;
    layer.clearLayers();
    const cur = latest.current.places;

    dayRoutes(cur).forEach(({ day, line }) =>
      L.polyline(line, { color: dayColor(day), weight: 3, opacity: 0.8, dashArray: '6 7', interactive: false }).addTo(layer),
    );
    cur.forEach((p, i) => {
      const m = L.marker([p.lat, p.lng], {
        draggable: true,
        icon: L.divIcon({
          html: `<span class="trip-pin" style="--pin:${dayColor(p.day)}">${i + 1}</span>`,
          className: `trip-pin-wrap ${selectedRef.current === i ? 'is-active' : ''}`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        }),
        zIndexOffset: selectedRef.current === i ? 1000 : 0,
      })
        .bindTooltip(p.name.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), {
          permanent: true,
          direction: 'right',
          offset: [12, 0],
          className: 'trip-label',
        })
        .addTo(layer);
      m.on('click', () => setSelected(i));
      // 拖曳圖釘微調位置
      m.on('dragend', () => {
        const { lat, lng } = m.getLatLng();
        const list = latest.current.places;
        latest.current.onChange(list.map((x, j) => (j === i ? { ...x, lat: round(lat), lng: round(lng) } : x)));
        setSelected(i);
      });
    });

    // 第一次有地點時，把畫面縮放到看得到全部
    if (cur.length && !fittedRef.current) {
      fittedRef.current = true;
      map.fitBounds(L.latLngBounds(cur.map((p) => [p.lat, p.lng])), { padding: [30, 30], maxZoom: 12 });
    }
  }

  const selectedRef = useRef<number | null>(null);
  selectedRef.current = selected;
  useEffect(draw, [places, selected]); // eslint-disable-line react-hooks/exhaustive-deps

  // 選了某個地點：地圖移過去
  useEffect(() => {
    const p = selected != null ? places[selected] : null;
    if (p && mapRef.current) mapRef.current.panTo([p.lat, p.lng]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const fitAll = () => {
    const L = LRef.current;
    if (!L || !mapRef.current || !places.length) return;
    mapRef.current.fitBounds(L.latLngBounds(places.map((p) => [p.lat, p.lng])), { padding: [30, 30], maxZoom: 12 });
  };

  return (
    <div className="mt-4 space-y-4">
      {/* 新增地點：搜尋 or 在地圖上點 */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-1 min-w-[260px] gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault(); // 不要送出整個文章表單
                runSearch();
              }
            }}
            placeholder="搜尋地名，例如 Jägala juga、嘉明湖"
            className="flex-1 rounded-md px-3 py-1.5 text-sm text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset"
          />
          <button
            type="button"
            onClick={runSearch}
            disabled={searching || !query.trim()}
            className="shrink-0 rounded-md bg-[#3d2a1c] px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40"
          >
            {searching ? '搜尋中…' : '搜尋'}
          </button>
        </div>
        <button
          type="button"
          onClick={() => setPickMode((m) => !m)}
          className={`shrink-0 rounded-md px-3 py-1.5 text-sm font-semibold ring-1 ${
            pickMode ? 'bg-[#ad864c] text-white ring-[#ad864c]' : 'bg-white text-gray-800 ring-gray-300 hover:bg-gray-50'
          }`}
        >
          {pickMode ? '在地圖上點一下…（按這裡取消）' : '📍 在地圖上點選新增'}
        </button>
        <label className="flex items-center gap-1.5 text-sm text-gray-700">
          新增到
          <select
            value={addDay}
            onChange={(e) => setAddDay(Number(e.target.value))}
            className="rounded-md border-gray-300 py-1 pl-2 pr-7 text-sm"
          >
            {dayOptions.map((d) => (
              <option key={d} value={d}>
                Day {d}
              </option>
            ))}
          </select>
        </label>
      </div>

      {gpxData && gpxData.waypoints.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setShowGpx((v) => !v)}
            className="rounded-md bg-white px-3 py-1.5 text-sm font-semibold text-gray-800 ring-1 ring-gray-300 hover:bg-gray-50"
          >
            🧭 從 GPX 航點匯入（{gpxData.waypoints.length} 個）{showGpx ? ' ▲' : ' ▼'}
          </button>
          {showGpx && (
            <GpxWaypointPicker
              waypoints={gpxData.waypoints}
              places={places}
              onAdd={(w) => {
                const day = w.day ?? addDay;
                // 自動綁到「D3 7/21」這種當天的標題
                const heading = headings.find((h) => dayOfHeading(h.text) === day);
                addPlace({
                  name: w.name,
                  lat: round(w.lat),
                  lng: round(w.lng),
                  day,
                  ...(heading && { anchor: heading.text }),
                  ...(w.ele != null && { note: `海拔 ${Math.round(w.ele).toLocaleString()} m` }),
                });
              }}
            />
          )}
        </div>
      )}

      {searchError && <p className="text-sm text-red-600">{searchError}</p>}
      {results && (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-2">
          {results.length === 0 ? (
            <p className="px-2 py-1 text-sm text-gray-500">
              找不到這個地名。可以換成當地語言或英文再試，或用「在地圖上點選新增」
            </p>
          ) : (
            <ul className="divide-y divide-gray-200">
              {results.map((r, i) => (
                <li key={i} className="flex items-center gap-3 px-2 py-1.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 truncate">{r.name}</p>
                    <p className="text-xs text-gray-500 truncate">{r.label}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      addPlace({ name: r.name, lat: round(r.lat), lng: round(r.lng) });
                      setResults(null);
                      setQuery('');
                    }}
                    className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#3d2a1c] ring-1 ring-[#ad864c] hover:bg-[#faf6ef]"
                  >
                    加入 Day {addDay}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={() => setResults(null)} className="mt-1 px-2 text-xs text-gray-500 hover:text-gray-800">
            關閉搜尋結果
          </button>
        </div>
      )}

      <div className="relative">
        <div
          ref={elRef}
          className={`h-[420px] rounded-lg border border-gray-200 ${pickMode ? 'cursor-crosshair' : ''}`}
          style={{ isolation: 'isolate' }}
        />
        {places.length > 1 && (
          <button
            type="button"
            onClick={fitAll}
            className="absolute top-2 right-2 z-[500] rounded-full bg-white/90 px-3 py-1 text-xs text-gray-700 shadow hover:bg-white"
          >
            看全部地點
          </button>
        )}
      </div>
      <p className="text-xs text-gray-500">
        可以直接拖曳地圖上的圖釘微調位置。前台地圖的編號、路線都照下面的順序；不同天會自動依天數排好。
      </p>

      {/* 地點清單 */}
      {places.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-300 py-6 text-center text-sm text-gray-500">
          還沒有地點。沒有地點的文章，前台就不會顯示地圖。
        </p>
      ) : (
        <ol className="space-y-2">
          {places.map((p, i) => {
            // 存的是標題「開頭的文字」（前台也是用開頭比對），下拉選單要找出對應的完整標題
            const matched = p.anchor ? headings.find((h) => h.text.startsWith(p.anchor!)) : undefined;
            const anchorFound = !p.anchor || !headings.length || Boolean(matched);
            const firstOfDay = i === 0 || places[i - 1].day !== p.day;
            const lastOfDay = i === places.length - 1 || places[i + 1].day !== p.day;
            return (
              <li
                key={i}
                onClick={() => setSelected(i)}
                className={`rounded-lg border p-3 transition ${
                  selected === i ? 'border-[#ad864c] bg-[#fdfaf4]' : 'border-gray-200 bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="trip-pin shrink-0" style={{ '--pin': dayColor(p.day) } as React.CSSProperties}>
                    {i + 1}
                  </span>
                  <input
                    value={p.name}
                    onChange={(e) => patch(i, { name: e.target.value })}
                    placeholder="地點名稱"
                    className="min-w-[180px] flex-1 rounded-md px-2 py-1 text-sm font-semibold text-gray-900 ring-1 ring-inset ring-gray-300"
                  />
                  <select
                    value={p.day}
                    onChange={(e) => patch(i, { day: Number(e.target.value) })}
                    className="rounded-md border-gray-300 py-1 pl-2 pr-7 text-sm"
                    aria-label="第幾天"
                  >
                    {dayOptions.map((d) => (
                      <option key={d} value={d}>
                        Day {d}
                      </option>
                    ))}
                  </select>
                  <div className="ml-auto flex items-center gap-1">
                    <IconBtn label="往上移" disabled={firstOfDay} onClick={() => move(i, -1)}>↑</IconBtn>
                    <IconBtn label="往下移" disabled={lastOfDay} onClick={() => move(i, 1)}>↓</IconBtn>
                    <a
                      href={googleMapsUrl(p)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="rounded px-2 py-1 text-xs text-gray-500 hover:bg-gray-100"
                      title="在 Google Maps 確認位置"
                    >
                      Google
                    </a>
                    <IconBtn label="刪除" onClick={() => remove(i)} danger>
                      ✕
                    </IconBtn>
                  </div>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <label className="text-xs text-gray-500">
                    綁在文章的標題
                    <select
                      value={matched?.text ?? p.anchor ?? ''}
                      onChange={(e) => patch(i, { anchor: e.target.value || undefined })}
                      className={`mt-0.5 block w-full rounded-md py-1 pl-2 pr-7 text-sm text-gray-800 ${
                        anchorFound ? 'border-gray-300' : 'border-red-400'
                      }`}
                    >
                      <option value="">（不綁標題）</option>
                      {!anchorFound && <option value={p.anchor}>⚠ 找不到標題：{p.anchor}</option>}
                      {headings.map((h, k) => (
                        <option key={k} value={h.text}>
                          {'　'.repeat(h.level - 1)}
                          {h.text}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs text-gray-500">
                    簡短說明（選填，會顯示在手機地圖的卡片上）
                    <input
                      value={p.note ?? ''}
                      onChange={(e) => patch(i, { note: e.target.value || undefined })}
                      placeholder="例如：高位沼澤木棧道"
                      className="mt-0.5 block w-full rounded-md px-2 py-1 text-sm text-gray-800 ring-1 ring-inset ring-gray-300"
                    />
                  </label>
                </div>
                <p className="mt-1.5 text-[11px] text-gray-400">
                  {p.lat}, {p.lng}
                </p>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

const round = (n: number) => Math.round(n * 100000) / 100000; // 小數 5 位 ≈ 1 公尺，夠用

function IconBtn({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`h-7 w-7 rounded p-0 text-sm disabled:opacity-25 ${
        danger ? 'text-red-600 hover:bg-red-50' : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      {children}
    </button>
  );
}

// 讀取文章的 GPX（網址或還沒上傳的檔案）
function useGpx(source: File | string | null | undefined) {
  const [data, setData] = useState<ParsedGpx | null>(null);
  useEffect(() => {
    setData(null);
    if (!source) return;
    let cancelled = false;
    const job = typeof source === 'string' ? loadGpx(source) : source.text().then(parseGpx);
    job.then((g) => !cancelled && setData(g)).catch((err) => console.error('GPX 讀取失敗', err));
    return () => {
      cancelled = true;
    };
  }, [source]);
  return data;
}

// GPX 航點清單：依天分組，挑重要的（營地、山頂、工作站）一個一個加進文章地圖
function GpxWaypointPicker({
  waypoints,
  places,
  onAdd,
}: {
  waypoints: GpxWaypoint[];
  places: MapPlace[];
  onAdd: (w: GpxWaypoint) => void;
}) {
  const [filter, setFilter] = useState('');
  const q = filter.trim().toLowerCase();
  const list = waypoints.filter((w) => !q || w.name.toLowerCase().includes(q));
  const added = (w: GpxWaypoint) =>
    places.some((p) => Math.abs(p.lat - w.lat) < 1e-4 && Math.abs(p.lng - w.lng) < 1e-4);

  return (
    <div className="mt-2 rounded-lg border border-gray-200 bg-gray-50 p-2">
      <div className="flex items-center gap-2 px-1 pb-2">
        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
          placeholder="篩選航點名稱，例如 營地、山屋"
          className="flex-1 rounded-md px-3 py-1 text-sm text-gray-900 ring-1 ring-inset ring-gray-300 placeholder:text-gray-400"
        />
        <span className="shrink-0 text-xs text-gray-500">天數依航點時間自動判斷</span>
      </div>
      <ul className="max-h-72 overflow-y-auto divide-y divide-gray-200">
        {list.map((w, i) => {
          const isAdded = added(w);
          const newDay = i === 0 || list[i - 1].day !== w.day;
          return (
            <li key={`${w.lat},${w.lng},${w.time}`}>
              {newDay && (
                <p className="sticky top-0 bg-gray-50 px-2 pt-2 pb-1 text-xs font-semibold" style={{ color: w.day ? dayColor(w.day) : '#6b7280' }}>
                  {w.day ? `Day ${w.day}` : '沒有時間的航點'}
                </p>
              )}
              <div className="flex items-center gap-3 px-2 py-1.5">
                <span className="w-20 shrink-0 text-xs tabular-nums text-gray-500">
                  {w.time ? formatGpxTime(w.time, w.lat, w.lng) : ''}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm text-gray-900">{w.name}</span>
                {w.ele != null && (
                  <span className="shrink-0 text-xs tabular-nums text-gray-400">{Math.round(w.ele)} m</span>
                )}
                <button
                  type="button"
                  disabled={isAdded}
                  onClick={() => onAdd(w)}
                  className="shrink-0 rounded-full bg-white px-3 py-0.5 text-xs font-semibold text-[#3d2a1c] ring-1 ring-[#ad864c] hover:bg-[#faf6ef] disabled:opacity-40 disabled:ring-gray-300"
                >
                  {isAdded ? '已加入' : '加入'}
                </button>
              </div>
            </li>
          );
        })}
        {list.length === 0 && <li className="px-2 py-2 text-sm text-gray-500">沒有符合的航點</li>}
      </ul>
    </div>
  );
}
