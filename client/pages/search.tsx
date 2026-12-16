import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';
import { getArticles, searchArticles, SearchResult } from '../lib/api';
import { SITE_NAME, articlePath } from '../lib/seo';
import { TagChip, useTags } from '../lib/tags';
import { cachePublicPage } from '../lib/pageCache';
import PageTitle from '../components/PageTitle';

// 搜尋文章：/search?q=關鍵字
// 在伺服器端就把結果抓好：網址可以直接分享、按上一頁也會回到同樣的結果。
// 還沒輸入關鍵字時列出全部文章，上方顯示最近搜尋過的關鍵字和標籤

interface SearchPageProps {
  q: string;
  results: SearchResult[];
  error: string;
}

export const getServerSideProps: GetServerSideProps<SearchPageProps> = async ({ query, res }) => {
  const q = typeof query.q === 'string' ? query.q.trim().slice(0, 60) : '';
  try {
    // 沒有關鍵字：列出全部已發布的文章（摘錄用簡介）
    const results: SearchResult[] = q
      ? await searchArticles(q)
      : (await getArticles({ status: 'published' })).map((a) => ({
          _id: a._id,
          slug: a.slug ?? null,
          title: a.title,
          summary: a.summary,
          image: a.image,
          tags: a.tags,
          start_date: a.start_date,
          end_date: a.end_date,
          snippet: a.summary.replace(/\s+/g, ' ').slice(0, 120),
        }));
    cachePublicPage(res);
    return { props: { q, results, error: '' } };
  } catch (err) {
    return { props: { q, results: [], error: (err as Error).message } };
  }
};

/** 把文字裡的關鍵字標出來 */
function Highlight({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>;
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return (
    <>
      {text.split(re).map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="rounded-sm bg-[#f6e7c8] px-0.5 text-inherit">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

const formatDate = (d: string) => new Date(d).toLocaleDateString('zh-TW');

// 最近搜尋過的關鍵字：存在讀者自己的瀏覽器（localStorage），最多 8 個，新的在前
const RECENT_KEY = 'recent-searches';
const MAX_RECENT = 8;
function readRecent(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((x) => typeof x === 'string').slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}
function writeRecent(list: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, MAX_RECENT)));
  } catch {}
}

export default function SearchPage({ q, results, error }: SearchPageProps) {
  const router = useRouter();
  const { tags } = useTags();
  const [input, setInput] = useState(q);
  const inputRef = useRef<HTMLInputElement>(null);
  const words = q.split(/\s+/).filter(Boolean);
  const [recent, setRecent] = useState<string[]>([]);

  // 換了搜尋（例如按上一頁）時，輸入框跟著更新；有搜尋就記到「最近搜尋」
  useEffect(() => {
    setInput(q);
    const list = readRecent();
    if (q) {
      const next = [q, ...list.filter((x) => x !== q)];
      writeRecent(next);
      setRecent(next.slice(0, MAX_RECENT));
    } else {
      setRecent(list);
    }
  }, [q]);

  const removeRecent = (term: string) => {
    const next = recent.filter((x) => x !== term);
    writeRecent(next);
    setRecent(next);
  };
  const clearRecent = () => {
    writeRecent([]);
    setRecent([]);
  };

  const search = (value: string) => {
    const next = value.trim();
    router.push(next ? `/search?q=${encodeURIComponent(next)}` : '/search');
  };

  // 沒有結果、或還沒搜尋時，列出標籤讓讀者直接點（有文章的標籤才列）
  const browseTags = tags.filter((t) => t.articleCount > 0);

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 md:px-8">
      <Head>
        <title key="title">{q ? `搜尋「${q}」｜${SITE_NAME}` : `搜尋文章｜${SITE_NAME}`}</title>
        {/* 搜尋結果頁不給搜尋引擎收錄（內容跟文章頁重複），但裡面的連結可以跟進去 */}
        <meta key="robots" name="robots" content="noindex, follow" />
      </Head>

      <PageTitle as="h1" zh="搜尋文章" en="Search" className="mt-8 md:mt-12" />

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          search(input);
        }}
        className="mt-6 flex items-center gap-2 rounded-full bg-white px-4 py-2 shadow-sm ring-1 ring-gray-200 focus-within:ring-2 focus-within:ring-[#ad864c]"
      >
        <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-gray-400" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="9" cy="9" r="5.5" />
          <path d="M13 13l4 4" />
        </svg>
        <input
          ref={inputRef}
          type="search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="搜尋山名、地點、國家…例如 奇萊、多洛米蒂"
          aria-label="搜尋文章"
          enterKeyHint="search"
          // 不要瀏覽器預設的黑色外框（外層圓角框聚焦時已經會變金色），也藏掉瀏覽器內建的藍色 ✕（換成下面自己的）
          className="search-input min-w-0 flex-1 border-0 bg-transparent px-0 py-1.5 text-base text-gray-900 outline-none placeholder:text-gray-400 focus:outline-none focus:ring-0"
        />
        {input && (
          <button
            type="button"
            onClick={() => {
              // 清掉關鍵字：回到「全部文章＋最近搜尋＋標籤」
              setInput('');
              if (q) search('');
              inputRef.current?.focus();
            }}
            aria-label="清除"
            title="清除"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full p-0 text-gray-400 transition-colors hover:bg-[#f3ece1] hover:text-[#885f58]"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M6 6l8 8M14 6l-8 8" />
            </svg>
          </button>
        )}
        <button
          type="submit"
          className="shrink-0 rounded-full bg-[#3d2a1c] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#5a4130]"
        >
          搜尋
        </button>
      </form>

      {error && <p className="mt-6 text-center text-sm text-red-600">搜尋失敗，請稍後再試（{error}）</p>}

      {/* 還沒搜尋時：最近搜尋過的關鍵字、標籤，點了直接搜尋 */}
      {!q && (recent.length > 0 || browseTags.length > 0) && (
        <div className="mt-6 space-y-4">
          {recent.length > 0 && (
            <div>
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">最近搜尋</p>
                <button
                  type="button"
                  onClick={clearRecent}
                  className="p-0 text-xs text-gray-400 hover:text-[#885f58]"
                >
                  全部清除
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {recent.map((term) => (
                  <span
                    key={term}
                    className="inline-flex items-center rounded-full bg-[#f3ece1] text-sm text-[#3d2a1c]"
                  >
                    <button
                      type="button"
                      onClick={() => search(term)}
                      className="rounded-l-full py-1 pl-3 pr-1 hover:text-[#885f58]"
                    >
                      {term}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRecent(term)}
                      aria-label={`從最近搜尋移除「${term}」`}
                      className="flex h-7 w-7 items-center justify-center rounded-full p-0 text-gray-400 hover:text-[#885f58]"
                    >
                      <svg viewBox="0 0 20 20" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M6 6l8 8M14 6l-8 8" />
                      </svg>
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
          {browseTags.length > 0 && (
            <div>
              <p className="text-sm text-gray-500">標籤</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {browseTags.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => search(t.label)}
                    className="rounded-full p-0 transition-opacity hover:opacity-80"
                  >
                    <TagChip value={t.value} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {!error && (
        <p className="mt-8 text-sm text-gray-500">
          {q ? (
            <>
              「<span className="font-semibold text-gray-900">{q}</span>」找到 {results.length} 篇文章
            </>
          ) : (
            <>全部文章 · {results.length} 篇</>
          )}
        </p>
      )}

      {results.length > 0 && (
        <ul className="mt-4 divide-y divide-gray-100">
          {results.map((a) => (
            <li key={a._id}>
              <Link href={articlePath(a)} className="group flex gap-4 py-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={a.image}
                  alt=""
                  loading="lazy"
                  className="h-20 w-28 shrink-0 rounded-md object-cover sm:h-24 sm:w-36"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold leading-snug text-gray-900 group-hover:text-[#885f58] sm:text-lg">
                    <Highlight text={a.title} words={words} />
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    {formatDate(a.start_date)}
                    {a.end_date && a.end_date !== a.start_date ? ` ～ ${formatDate(a.end_date)}` : ''}
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-gray-600">
                    <Highlight text={a.snippet} words={words} />
                  </p>
                  {a.tags.length > 0 && (
                    <div className="mt-2 hidden flex-wrap gap-1.5 sm:flex">
                      {a.tags.map((t) => (
                        <TagChip key={t} value={t} />
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {q && results.length === 0 && !error && browseTags.length > 0 && (
        <div className="mt-10">
          <p className="text-sm text-gray-500">換個關鍵字試試，或從標籤找文章：</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {browseTags.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => search(t.label)}
                className="rounded-full p-0 transition-opacity hover:opacity-80"
              >
                <TagChip value={t.value} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
