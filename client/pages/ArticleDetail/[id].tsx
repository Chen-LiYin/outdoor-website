import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import DiaryCard from '../../components/DiaryCard';
import {
  getArticle,
  getRelatedArticles,
  getTags,
  Article,
  Tag,
} from '../../lib/api';
import { TOKEN_COOKIE } from '../../lib/authToken';
import { cachePublicPage } from '../../lib/pageCache';
import { TagChip } from '../../lib/tags';
import { SITE_NAME, absoluteUrl, articlePath } from '../../lib/seo';
import 'ckeditor5/ckeditor5-content.css';
import { useCallback, useState } from 'react';
import ImageLightbox, { LightboxImage } from '../../components/ImageLightbox';
import { ResolvedPlace, dayColor, getArticlePlaces, sectionDays } from '../../lib/articlePlaces';
import type { MapFocus } from '../../components/ArticleMap/TripMapCanvas';
import {
  TripMapDesktop,
  TripMapMobile,
  useIsDesktop,
} from '../../components/ArticleMap/ArticleTripMap';

interface TocItem {
  id: string;
  text: string;
  level: number;
}

interface ArticleDetailProps {
  article: Article;
  related: Article[];
  contentHtml: string;
  toc: TocItem[];
  tags: Tag[];
  places: ResolvedPlace[];
  sectionDay: Record<string, number>; // 標題 id → 第幾天，地圖跟著文章捲動時用
}

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

// 在伺服器端跑，沒有 DOMParser 可用，所以用正規表示式幫 h1~h3 加上 id 並產生目錄
function addHeadingIds(html: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];

  const result = html.replace(
    /<h([1-3])(\s[^>]*)?>([\s\S]*?)<\/h\1>/gi,
    (_match, level: string, attrs = '', inner: string) => {
      const id = `heading-${toc.length}`;
      toc.push({
        id,
        text: decodeEntities(inner.replace(/<[^>]+>/g, '')).trim(),
        level: Number(level),
      });
      const cleanAttrs = attrs.replace(/\sid\s*=\s*("[^"]*"|'[^']*')/i, '');
      return `<h${level} id="${id}"${cleanAttrs}>${inner}</h${level}>`;
    },
  );

  return { html: result, toc };
}

// 文章裡的超連結一律開新分頁，讀者看完連結還回得來；
// 頁內錨點（# 開頭）不處理。舊文章不用重存，輸出時統一加上
function openLinksInNewTab(html: string): string {
  return html.replace(/<a\s([^>]*)>/gi, (match, attrs: string) => {
    const href = attrs.match(/href\s*=\s*["']([^"']*)["']/i)?.[1];
    if (!href || href.startsWith('#')) return match;
    const cleanAttrs = attrs
      .replace(/\s*target\s*=\s*("[^"]*"|'[^']*')/i, '')
      .replace(/\s*rel\s*=\s*("[^"]*"|'[^']*')/i, '');
    // noopener：新分頁不能反過來控制原本這一頁，是開新分頁的標準安全設定
    return `<a ${cleanAttrs} target="_blank" rel="noopener noreferrer">`;
  });
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 文章地圖：把每個地點對應到文章的標題（用標題開頭的文字比對），
// 並在那個標題底下插入一排「📍 地點」小標籤，點了可以在地圖上看這個點
function attachPlaces(html: string, toc: TocItem[], places: ReturnType<typeof getArticlePlaces>) {
  const resolved: ResolvedPlace[] = places.map((p) => ({
    ...p,
    headingId: (p.anchor && toc.find((t) => t.text.startsWith(p.anchor!))?.id) || null,
  }));
  const groups = new Map<string, number[]>();
  resolved.forEach((p, i) => {
    if (p.headingId) groups.set(p.headingId, [...(groups.get(p.headingId) ?? []), i]);
  });
  let out = html;
  groups.forEach((indexes, headingId) => {
    const chips = indexes
      .map(
        (i) =>
          `<button type="button" class="place-chip" data-place="${i}">` +
          `<span class="place-chip-num" style="background:${dayColor(resolved[i].day)}">${i + 1}</span>` +
          `${escapeHtml(resolved[i].name)}</button>`,
      )
      .join('');
    out = out.replace(
      new RegExp(`(<h([1-3]) id="${headingId}"[^>]*>[\\s\\S]*?</h\\2>)`),
      `$1<div class="place-chips" aria-label="這一段的地點">${chips}</div>`,
    );
  });
  return { html: out, places: resolved };
}

// 在伺服器端先把文章抓好再輸出 HTML，搜尋引擎和 FB / LINE 的分享預覽才看得到內文和 meta
export const getServerSideProps: GetServerSideProps<
  ArticleDetailProps
> = async ({ params, req, res, resolvedUrl }) => {
  // 這個頁面同時給 /ArticleDetail/[id]（舊網址）和 /posts/[slug]（新網址）用，後端兩種都查得到
  const id = params?.id ?? params?.slug;
  if (typeof id !== 'string') return { notFound: true };

  let article: Article;
  try {
    // 登入後的 token 一起帶上，自己才能預覽草稿；一般讀者看草稿會是 404
    article = await getArticle(id, req.cookies[TOKEN_COOKIE]);
  } catch {
    return { notFound: true };
  }

  // 每篇文章只留一個正式網址：有網址代稱就是 /posts/代稱。從舊網址（文章 id）進來的，
  // 永久轉址（308）過去，Google 會把收錄和排名轉到新網址，別人分享過的舊連結也不會壞
  const canonical = articlePath(article);
  const [path, query] = resolvedUrl.split('?');
  if (decodeURIComponent(path) !== canonical) {
    return { redirect: { destination: canonical + (query ? `?${query}` : ''), permanent: true } };
  }

  let related: Article[] = [];
  let tags: Tag[] = [];
  let complete = true;
  [related, tags] = await Promise.all([
    getRelatedArticles(id).catch(() => ((complete = false), [] as Article[])),
    getTags().catch(() => ((complete = false), [] as Tag[])),
  ]);
  // 草稿（只有登入才看得到）絕對不能暫存，不然會被 CDN 給一般讀者看到
  if (complete && article.status === 'published') cachePublicPage(res);
  const { html: withIds, toc } = addHeadingIds(openLinksInNewTab(article.content));
  const { html, places } = attachPlaces(withIds, toc, getArticlePlaces(article));

  const sectionDay = sectionDays(toc);

  return { props: { article, related, contentHtml: html, toc, tags, places, sectionDay } };
};

export default function ArticleDetail({
  article,
  related,
  contentHtml,
  toc,
  places,
  sectionDay,
}: ArticleDetailProps) {
  // 有設定地點、或有附 GPX 軌跡，就顯示文章地圖
  const gpxUrl = article.gpx_file || null;
  const hasMap = places.length > 0 || !!gpxUrl;
  const isDesktop = useIsDesktop();
  const [mapFocus, setMapFocus] = useState<MapFocus>({ type: 'all' });
  const [sheetIndex, setSheetIndex] = useState<number | null>(null);
  const stableSetFocus = useCallback((f: MapFocus) => setMapFocus(f), []);

  const [lightbox, setLightbox] = useState<{ images: LightboxImage[]; index: number } | null>(null);

  const handleArticleClick = (e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;

    // 文章裡的「📍 地點」小標籤：電腦版讓右邊地圖移到這個點；手機版打開全螢幕地圖
    const chip = target.closest<HTMLElement>('[data-place]');
    if (chip && hasMap) {
      const i = Number(chip.dataset.place);
      if (isDesktop) setMapFocus({ type: 'place', index: i });
      else setSheetIndex(i);
      return;
    }

    // 點照片：放大檢視，可以左右切換整篇文章的照片
    if (target.tagName === 'IMG') {
      const imgs = zoomableImages(e.currentTarget);
      const index = imgs.indexOf(target as HTMLImageElement);
      if (index < 0) return;
      setLightbox({
        index,
        images: imgs.map((img) => ({
          src: img.currentSrc || img.src,
          caption: img.closest('figure')?.querySelector('figcaption')?.textContent?.trim() || img.alt || '',
        })),
      });
    }
  };

  const pageTitle = `${article.title}｜${SITE_NAME}`;
  // 搜尋結果的摘要只會顯示約 120～160 字：把換行壓成一行、太長就截斷，不要整篇簡介塞進去
  const flatSummary = (article.summary ?? '').replace(/\s+/g, ' ').trim();
  const metaDescription = flatSummary.length > 150 ? `${flatSummary.slice(0, 150)}…` : flatSummary;
  const pageUrl = absoluteUrl(articlePath(article));
  // 結構化資料：告訴 Google 這是一篇文章（標題、照片、日期、作者），搜尋結果比較有機會顯示大圖與日期。
  // 「<」要跳脫，避免文章內容裡的文字提早結束 <script>
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    description: metaDescription,
    image: [absoluteUrl(article.image)],
    datePublished: article.createdAt,
    dateModified: article.updatedAt,
    author: { '@type': 'Person', name: 'Jerry', url: absoluteUrl('/') },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: absoluteUrl('/') },
    mainEntityOfPage: pageUrl,
    inLanguage: 'zh-Hant-TW',
  }).replace(/</g, '\\u003c');

  return (
    <>
      <Head>
        <title key="title">{pageTitle}</title>
        <meta key="description" name="description" content={metaDescription} />
        <meta key="og:type" property="og:type" content="article" />
        <meta key="og:title" property="og:title" content={pageTitle} />
        <meta
          key="og:description"
          property="og:description"
          content={metaDescription}
        />
        <meta
          key="og:image"
          property="og:image"
          content={absoluteUrl(article.image)}
        />
        <meta
          property="article:published_time"
          content={new Date(article.start_date).toISOString()}
        />
        <script
          key="ld-json"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd }}
        />
        {/* 草稿不該被搜尋引擎收錄 */}
        {article.status === 'draft' && (
          <meta key="robots" name="robots" content="noindex, nofollow" />
        )}
      </Head>

      {/* 手機左右留 16px，平板以上最寬 1000px 置中（原本 mx-auto 蓋掉了 mx-6，手機上文字會貼齊螢幕邊緣） */}
      <div className="px-4 sm:px-6 mt-4 md:mt-6 mx-auto max-w-[1000px]">
        <img
          src={article.image}
          alt={article.title}
          className="w-full aspect-video object-cover rounded-lg"
        />
        <h1 className="text-2xl md:text-3xl leading-snug font-semibold mt-5 md:mt-6 text-gray-900">
          {article.title}
        </h1>
        {/* 摘要：標題正下方一段淡色的導言，讓讀者一眼知道這篇在寫什麼 */}
        {article.summary && (
          <p className="mt-2 md:mt-3 text-sm md:text-[15px] leading-relaxed text-gray-500">
            {article.summary}
          </p>
        )}
        <div className="mt-3 flex items-center gap-3 text-sm text-gray-500">
          <time>
            {new Date(article.start_date).toLocaleDateString('zh-TW')} ~{' '}
            {new Date(article.end_date).toLocaleDateString('zh-TW')}
          </time>
        </div>
        <div className="mt-2 flex gap-2 flex-wrap">
          {article.tags.map((tag) => (
            <TagChip key={tag} value={tag} />
          ))}
        </div>

        {/* 手機、平板：標題下面放一張行程總覽小地圖，點了才打開全螢幕的互動地圖 */}
        {hasMap && isDesktop === false && (
          <TripMapMobile places={places} gpxUrl={gpxUrl} sheetIndex={sheetIndex} setSheetIndex={setSheetIndex} />
        )}

        <div className="mt-6 md:mt-10 flex flex-col lg:flex-row gap-6 lg:gap-10">
          <article
            className="ck-content article-body flex-1 min-w-0"
            onClick={handleArticleClick}
            dangerouslySetInnerHTML={{ __html: contentHtml }}
          />

          {/* 手機、平板：目錄放在文章前面，用淡色框框起來，太長就在框內捲動；電腦：放在右邊並跟著捲動 */}
          {(toc.length > 0 || hasMap) && (
            <aside
              className={`order-first lg:order-last shrink-0 rounded-lg bg-gray-50 p-4 lg:bg-transparent lg:p-0 ${
                hasMap ? 'lg:w-80' : 'lg:w-56'
              } ${toc.length === 0 ? 'hidden lg:block' : ''}`}
            >
              {/* 目錄比畫面高時：限制高度為「畫面高度 - 上方 Nav 的空間」，標題固定，清單自己捲動。
                  有文章地圖時（電腦版）：地圖在上、目錄在下，一起固定在右邊 */}
              <div className="flex flex-col max-h-64 lg:max-h-[calc(100vh-7rem)] lg:sticky lg:top-24">
                {hasMap && isDesktop && (
                  <TripMapDesktop
                    places={places}
                    tocIds={toc.map((t) => t.id)}
                    sectionDay={sectionDay}
                    gpxUrl={gpxUrl}
                    focus={mapFocus}
                    setFocus={stableSetFocus}
                  />
                )}
                {toc.length > 0 && (
                <p className="font-semibold text-gray-900 mb-3 shrink-0">
                  目錄
                </p>
                )}
                <ul className="toc-scroll min-h-0 space-y-2.5 text-sm leading-relaxed tracking-wide text-gray-600 overflow-y-auto overscroll-contain pr-3">
                  {toc.map((item) => (
                    <li
                      key={item.id}
                      style={{ paddingLeft: `${(item.level - 1) * 12}px` }}
                    >
                      <a href={`#${item.id}`} className="hover:text-[#b04c1e]">
                        {item.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          )}
        </div>

        {related.length > 0 && (
          <div className="mt-16 border-t border-gray-900/10 pt-8 mb-10">
            <p className="text-xl font-semibold text-gray-900 mb-4">
              相關文章推薦
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-8">
              {related.map((a) => (
                <DiaryCard
                  key={a._id}
                  id={a._id}
                  slug={a.slug}
                  title={a.title}
                  summary={a.summary}
                  image={a.image}
                  tags={a.tags}
                  date={new Date(a.start_date).toLocaleDateString('zh-TW')}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {lightbox && (
        <ImageLightbox
          images={lightbox.images}
          index={lightbox.index}
          onIndex={(index) => setLightbox((lb) => (lb ? { ...lb, index } : lb))}
          onClose={() => setLightbox(null)}
        />
      )}
    </>
  );
}

// 可以放大的照片：一般的文章照片。有連結的照片（點了要開連結）和「嵌入 HTML」裡的東西不算
function zoomableImages(root: HTMLElement) {
  return Array.from(root.querySelectorAll('img')).filter(
    (img) => !img.closest('a') && !img.closest('.raw-html-embed'),
  );
}
