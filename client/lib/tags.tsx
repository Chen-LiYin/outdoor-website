import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import chroma from "chroma-js";
import { getTags, Tag } from "./api";

export const DEFAULT_TAG_COLOR = "#ad864c";

interface TagsContextValue {
  tags: Tag[];
  reloadTags: () => Promise<void>;
}

const TagsContext = createContext<TagsContextValue>({
  tags: [],
  reloadTags: async () => {},
});

// 標籤現在存在資料庫，可以在後台新增／改名／換色。
// 有 getServerSideProps 的頁面會把 tags 一起放進 pageProps 傳進來（伺服器端輸出的 HTML 就有正確的標籤名稱）；
// 其他頁面則在瀏覽器端抓一次
export function TagsProvider({
  initialTags,
  children,
}: {
  initialTags?: Tag[];
  children: ReactNode;
}) {
  const [tags, setTags] = useState<Tag[]>(initialTags ?? []);

  const reloadTags = useCallback(async () => {
    try {
      setTags(await getTags());
    } catch {
      // 抓不到標籤時保留原本的，畫面最多顯示代碼，不影響其他功能
    }
  }, []);

  useEffect(() => {
    if (initialTags) {
      setTags(initialTags);
    } else if (tags.length === 0) {
      reloadTags();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTags]);

  return (
    <TagsContext.Provider value={{ tags, reloadTags }}>
      {children}
    </TagsContext.Provider>
  );
}

export function useTags() {
  const { tags, reloadTags } = useContext(TagsContext);

  const findTag = (value: string) => tags.find((t) => t.value === value);

  return {
    tags,
    reloadTags,
    findTag,
    tagLabel: (value: string) => findTag(value)?.label ?? value,
    tagColor: (value: string) => findTag(value)?.color ?? DEFAULT_TAG_COLOR,
  };
}

// 標籤膠囊：文字用標籤顏色，背景用同色系的淡色。
// 一般用 value 查標籤；後台編輯時可以直接帶 label / color 預覽還沒儲存的樣子
export function TagChip({
  value,
  label,
  color: colorOverride,
}: {
  value?: string;
  label?: string;
  color?: string;
}) {
  const { tagLabel, tagColor } = useTags();
  const color = colorOverride ?? tagColor(value ?? "");

  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold"
      style={{ color, backgroundColor: chroma.mix("white", color, 0.12).hex() }}
    >
      {label ?? tagLabel(value ?? "")}
    </span>
  );
}
