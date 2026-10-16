import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import DiaryCard from '../../components/DiaryCard';
import { getArticle, getRelatedArticles, Article } from '../../lib/api';
import { tagLabel } from '../../lib/tags';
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

// 在伺服器端先把文章抓好再輸出 HTML，搜尋引擎和 FB / LINE 的分享預覽才看得到內文和 meta
export const getServerSideProps: GetServerSideProps<ArticleDetailProps> = async ({
  params,
}) => {
  const id = params?.id;
  if (typeof id !== 'string') return { notFound: true };

  let article: Article;
  try {
    article = await getArticle(id);
  } catch {
    return { notFound: true };
  }

  const related = await getRelatedArticles(id).catch(() => [] as Article[]);
  const { html, toc } = addHeadingIds(article.content);

  return { props: { article, related, contentHtml: html, toc } };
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

      <div className="mx-6 mt-6 mx-auto lg:w-[1000px] md:w-[800px]">
        <img
          src={article.image}
          alt={article.title}
          className="w-full aspect-video object-cover rounded-lg"
        />
        <h1 className="text-3xl font-semibold mt-6 text-gray-900">
          {article.title}
        </h1>
        <div className="mt-2 flex items-center gap-3 text-sm text-gray-500">
          <time>
            {new Date(article.start_date).toLocaleDateString('zh-TW')} ~{' '}
            {new Date(article.end_date).toLocaleDateString('zh-TW')}
          </time>
        </div>
        <div className="mt-2 flex gap-2 flex-wrap">
          {article.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full bg-[#fff6e8] px-2 py-1 text-xs font-semibold text-[#ad864c]"
            >
              {tagLabel(tag)}
            </span>
          ))}
        </div>

        <div className="mt-10 flex flex-col lg:flex-row gap-10">
          <article
            className="ck-content flex-1 min-w-0"
            dangerouslySetInnerHTML={{ __html: contentHtml }}
          />

          {toc.length > 0 && (
            <aside className="lg:w-56 shrink-0">
              <div className="lg:sticky lg:top-24">
                <p className="font-semibold text-gray-900 mb-2">目錄</p>
                <ul className="space-y-1 text-sm text-gray-600">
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
            <div className="grid md:grid-cols-3 gap-2 grid-cols-1">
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
