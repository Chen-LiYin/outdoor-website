import React from 'react';
import Link from 'next/link';
import { Article } from '../../lib/api';
import { TagChip } from '../../lib/tags';
import { articlePath } from '../../lib/seo';

interface MapSidebarProps {
  articles: Article[];
  selectedId?: string;
  onSelectRoute: (article: Article) => void;
}

function formatDateRange(start: string, end: string) {
  const startText = new Date(start).toLocaleDateString('zh-TW');
  const endText = new Date(end).toLocaleDateString('zh-TW');
  return startText === endText ? startText : `${startText} ~ ${endText}`;
}

// 每篇文章只列一次（以前依標籤分組，一篇有三個標籤就會重複出現三次），依活動日期由新到舊
const MapSidebar = ({
  articles,
  selectedId,
  onSelectRoute,
}: MapSidebarProps) => {
  return (
    <div className="w-full md:w-64 bg-gray-100 md:h-screen shadow-md p-4 rounded-md overflow-y-auto">
      <h2 className="text-lg font-semibold mb-2">
        山行路線
        <span className="ml-2 text-sm font-normal text-gray-500">
          {articles.length} 條
        </span>
      </h2>
      {articles.length === 0 && (
        <p className="text-sm text-gray-500">還沒有帶 GPX 軌跡的文章</p>
      )}
      <ul className="space-y-2">
        {articles.map((article) => {
          const isSelected = selectedId === article._id;
          return (
            <li
              key={article._id}
              onClick={() => onSelectRoute(article)}
              className={`cursor-pointer p-3 rounded-md text-sm transition ${
                isSelected
                  ? 'bg-[#fff6e8] ring-1 ring-[#ad864c]'
                  : 'bg-white hover:bg-gray-50'
              }`}
            >
              <p
                className={`font-semibold ${
                  isSelected ? 'text-[#ad864c]' : 'text-gray-900'
                }`}
              >
                {article.title}
              </p>
              <time className="block mt-1 text-xs text-gray-500">
                {formatDateRange(article.start_date, article.end_date)}
              </time>
              {article.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {article.tags.map((tag) => (
                    <TagChip key={tag} value={tag} />
                  ))}
                </div>
              )}
              {/* stopPropagation：點連結是去看文章，不要同時觸發選路線 */}
              <Link
                href={articlePath(article)}
                onClick={(e) => e.stopPropagation()}
                className="inline-block mt-2 text-xs font-semibold text-[#b04c1e] hover:text-[#752f0f]"
              >
                閱讀文章 →
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default MapSidebar;
