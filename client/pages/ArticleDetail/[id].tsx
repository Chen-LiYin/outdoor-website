import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import DiaryCard from '../../components/DiaryCard';
import { getArticle, getRelatedArticles, Article } from '../../lib/api';
import { tagLabel } from '../../lib/tags';
import 'ckeditor5/ckeditor5-content.css';
import Image from 'next/image';

interface TocItem {
  id: string;
  text: string;
  level: number;
}

function addHeadingIds(html: string): { html: string; toc: TocItem[] } {
  if (typeof window === 'undefined') return { html, toc: [] };

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const headings = doc.querySelectorAll('h1, h2, h3');
  const toc: TocItem[] = [];

  headings.forEach((heading, index) => {
    const id = `heading-${index}`;
    heading.id = id;
    toc.push({
      id,
      text: heading.textContent ?? '',
      level: Number(heading.tagName.substring(1)),
    });
  });

  return { html: doc.body.innerHTML, toc };
}

export default function ArticleDetail() {
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : null;

  const [article, setArticle] = useState<Article | null>(null);
  const [related, setRelated] = useState<Article[]>([]);
  const [toc, setToc] = useState<TocItem[]>([]);
  const [contentHtml, setContentHtml] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    getArticle(id)
      .then((data) => {
        setArticle(data);
        const { html, toc: parsedToc } = addHeadingIds(data.content);
        setContentHtml(html);
        setToc(parsedToc);
      })
      .catch((err) => setError(err.message));

    getRelatedArticles(id)
      .then(setRelated)
      .catch(() => {});
  }, [id]);

  if (error) {
    return <p className="text-center text-red-600 mt-10">{error}</p>;
  }

  if (!article) {
    return (
      <div className="flex justify-center text-gray-500 mt-10">
        <Image
          src={require('../../public/loading.gif')}
          alt="loading"
          width={250}
        />
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{article.title}｜Jerry's Diary</title>
        <meta name="description" content={article.summary} />
        <meta property="og:title" content={article.title} />
        <meta property="og:description" content={article.summary} />
        <meta property="og:image" content={article.image} />
        <meta property="og:type" content="article" />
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
