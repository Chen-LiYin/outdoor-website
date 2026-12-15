import React, { useEffect, useState } from "react";
import { FaArrowUp, FaArrowDown, FaTimes } from "react-icons/fa";
import { getArticles, getPinnedArticles, setPinnedArticles, Article } from "../../lib/api";
import { articlePath } from "../../lib/seo";

const formatDate = (date: string) => new Date(date).toLocaleDateString("zh-TW");

// 首頁輪播要顯示哪些文章、順序為何。一篇都沒釘選時，首頁會自動顯示最新的 5 篇
export default function PinTable() {
  const [pinned, setPinned] = useState<Article[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () =>
    Promise.all([getPinnedArticles(), getArticles({ status: "published" })])
      .then(([pinnedList, all]) => {
        setPinned(pinnedList);
        setArticles(all);
      })
      .catch((err) => setError(err.message));

  useEffect(() => {
    load();
  }, []);

  // 每次調整都把完整的釘選清單（含順序）存回去
  const save = async (ids: string[]) => {
    setError("");
    setBusy(true);
    try {
      await setPinnedArticles(ids);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const pinnedIds = pinned.map((a) => a._id);
  const unpinned = articles.filter((a) => !pinnedIds.includes(a._id));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    save([...pinnedIds, selectedId]);
    setSelectedId("");
  };

  const move = (index: number, offset: number) => {
    const ids = [...pinnedIds];
    [ids[index], ids[index + offset]] = [ids[index + offset], ids[index]];
    save(ids);
  };

  const remove = (id: string) => save(pinnedIds.filter((pid) => pid !== id));

  return (
    // pl-[12rem] 讓出左邊固定的側欄，跟其他後台頁面一致
    <div className="w-full pl-[12rem]">
      <section className="sm:p-5 antialiased">
        <p className="px-4 text-xl">首頁釘選</p>
        <div className="bg-white relative shadow-md sm:rounded-lg overflow-hidden p-4 mt-2">
          <p className="text-sm text-gray-500 mb-4">
            釘選的文章會依照下面的順序顯示在首頁的輪播。一篇都沒釘選時，首頁會自動顯示最新的 5
            篇文章。草稿不能釘選。
          </p>

          <form onSubmit={handleAdd} className="flex flex-wrap gap-2 mb-4">
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="flex-1 min-w-[16rem] border rounded px-3 py-2 bg-white"
            >
              <option value="">選擇要釘選的文章…</option>
              {unpinned.map((article) => (
                <option key={article._id} value={article._id}>
                  {formatDate(article.start_date)}　{article.title}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={busy || !selectedId}
              className="px-4 py-2 rounded bg-[#f6c68a] hover:bg-[#f9be77] text-black disabled:opacity-40"
            >
              釘選到首頁
            </button>
          </form>

          {error && <p className="text-red-600 mb-3">{error}</p>}

          <table className="w-full text-left text-sm">
            <thead className="border-b text-gray-500">
              <tr>
                <th className="py-2 w-12 text-center">#</th>
                <th className="py-2 w-20">順序</th>
                <th className="py-2 w-32">封面</th>
                <th className="py-2">文章</th>
                <th className="py-2 w-12"></th>
              </tr>
            </thead>
            <tbody>
              {pinned.map((article, index) => (
                <tr key={article._id} className="border-b">
                  <td className="py-2 text-center text-gray-500">{index + 1}</td>
                  <td className="py-2">
                    <button
                      type="button"
                      aria-label="往前移"
                      disabled={busy || index === 0}
                      onClick={() => move(index, -1)}
                      className="p-1 disabled:opacity-20"
                    >
                      <FaArrowUp />
                    </button>
                    <button
                      type="button"
                      aria-label="往後移"
                      disabled={busy || index === pinned.length - 1}
                      onClick={() => move(index, 1)}
                      className="p-1 disabled:opacity-20"
                    >
                      <FaArrowDown />
                    </button>
                  </td>
                  <td className="py-2">
                    {article.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={article.image}
                        alt=""
                        className="w-28 h-16 object-cover rounded"
                        loading="lazy"
                      />
                    )}
                  </td>
                  <td className="py-2">
                    <a
                      href={articlePath(article)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-900 hover:underline"
                    >
                      {article.title}
                    </a>
                    <p className="text-xs text-gray-500">{formatDate(article.start_date)}</p>
                  </td>
                  <td className="py-2">
                    <button
                      type="button"
                      aria-label="取消釘選"
                      title="取消釘選"
                      disabled={busy}
                      onClick={() => remove(article._id)}
                      className="p-1 text-gray-500 hover:text-red-600"
                    >
                      <FaTimes />
                    </button>
                  </td>
                </tr>
              ))}
              {pinned.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-gray-400">
                    還沒有釘選文章（首頁目前顯示最新的 5 篇）
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
