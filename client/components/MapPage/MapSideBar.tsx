import React from "react";
import { Article } from "../../lib/api";
import { useTags } from "../../lib/tags";

interface MapSidebarProps {
  groups: Record<string, Article[]>;
  selectedId?: string;
  onSelectRoute: (article: Article) => void;
}

const MapSidebar = ({ groups, selectedId, onSelectRoute }: MapSidebarProps) => {
  const { tags: allTags, tagLabel } = useTags();
  // 依後台設定的標籤順序排列，沒有對應標籤的（例如「其他」）排最後
  const orderOf = (value: string) => {
    const index = allTags.findIndex((t) => t.value === value);
    return index === -1 ? Infinity : index;
  };
  const tags = Object.keys(groups).sort((a, b) => orderOf(a) - orderOf(b));

  return (
    <div className="w-full md:w-64 bg-gray-100 md:h-screen shadow-md p-4 rounded-md overflow-y-auto">
      <h2 className="text-lg font-semibold mb-2">山行路線</h2>
      {tags.length === 0 && (
        <p className="text-sm text-gray-500">還沒有帶 GPX 軌跡的文章</p>
      )}
      {tags.map((tag) => (
        <div key={tag} className="mb-4">
          <p className="text-sm font-semibold text-[#ad864c] mb-1">
            {tagLabel(tag)}
          </p>
          <ul className="rounded-md">
            {groups[tag].map((article) => (
              <li
                key={article._id}
                className={`cursor-pointer p-2 rounded-md text-sm ${
                  selectedId === article._id
                    ? "bg-[#fff6e8] text-[#ad864c] font-semibold"
                    : "hover:bg-gray-200"
                }`}
                onClick={() => onSelectRoute(article)}
              >
                {article.title}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
};

export default MapSidebar;
