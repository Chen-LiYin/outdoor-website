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
import { SITE_NAME, absoluteUrl } from '../../lib/seo';
import 'ckeditor5/ckeditor5-content.css';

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

// 在伺服器端先把文章抓好再輸出 HTML，搜尋引擎和 FB / LINE 的分享預覽才看得到內文和 meta
export const getServerSideProps: GetServerSideProps<
  ArticleDetailProps
> = async ({ params, req, res }) => {
  const id = params?.id;
  if (typeof id !== 'string') return { notFound: true };

  let article: Article;
  try {
    // 登入後的 token 一起帶上，自己才能預覽草稿；一般讀者看草稿會是 404
    article = await getArticle(id, req.cookies[TOKEN_COOKIE]);
  } catch {
    return { notFound: true };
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
  const { html, toc } = addHeadingIds(openLinksInNewTab(article.content));

  return { props: { article, related, contentHtml: html, toc, tags } };
};

export default function ArticleDetail({
  article,
  related,
  contentHtml,
  toc,
}: ArticleDetailProps) {
  const pageTitle = `${article.title}｜${SITE_NAME}`;

  return (
    <>
      <Head>
        <title key="title">{pageTitle}</title>
        <meta key="description" name="description" content={article.summary} />
        <meta key="og:type" property="og:type" content="article" />
        <meta key="og:title" property="og:title" content={pageTitle} />
        <meta
          key="og:description"
          property="og:description"
          content={article.summary}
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

        <div className="mt-6 md:mt-10 flex flex-col lg:flex-row gap-6 lg:gap-10">
          <article
            className="ck-content article-body flex-1 min-w-0"
            dangerouslySetInnerHTML={{ __html: contentHtml }}
          />

          {/* 手機、平板：目錄放在文章前面，用淡色框框起來，太長就在框內捲動；電腦：放在右邊並跟著捲動 */}
          {toc.length > 0 && (
            <aside className="order-first lg:order-last lg:w-56 shrink-0 rounded-lg bg-gray-50 p-4 lg:bg-transparent lg:p-0">
              {/* 目錄比畫面高時：限制高度為「畫面高度 - 上方 Nav 的空間」，標題固定，清單自己捲動 */}
              <div className="flex flex-col max-h-64 lg:max-h-[calc(100vh-8rem)] lg:sticky lg:top-24">
                <p className="font-semibold text-gray-900 mb-3 shrink-0">
                  目錄
                </p>
                <ul className="toc-scroll space-y-2.5 text-sm leading-relaxed tracking-wide text-gray-600 overflow-y-auto overscroll-contain pr-3">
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
    </>
  );
}
