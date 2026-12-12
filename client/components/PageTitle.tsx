// 各頁、各區塊的標題：中文標題＋下面一行金色的英文小字（字距拉開、全大寫）
// as="h1" 給頁面大標（一頁只能有一個 h1），區塊標題用預設的 h2
export default function PageTitle({
  zh,
  en,
  as: Tag = 'h2',
  className = '',
}: {
  zh: string;
  en: string;
  as?: 'h1' | 'h2';
  className?: string;
}) {
  return (
    <div className={`text-center ${className}`}>
      <Tag className="text-lg md:text-xl text-gray-900">{zh}</Tag>
      <p aria-hidden className="text-[10px] md:text-[11px] tracking-[0.25em] uppercase text-[#ad864c] mt-1">
        {en}
      </p>
    </div>
  );
}
