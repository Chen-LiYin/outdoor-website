import React, { useEffect, useState } from "react";
import { FaArrowUp, FaArrowDown, FaTrashAlt, FaSave } from "react-icons/fa";
import {
  getReels,
  createReel,
  deleteReel,
  reorderReels,
  updateReelCaption,
  Reel,
} from "../../lib/api";
import { reelUrl } from "../InstagramReels";

// 管理日常隨筆頁要嵌入的 IG Reels：貼網址新增、調順序、刪除
export default function ReelTable() {
  const [reels, setReels] = useState<Reel[]>([]);
  const [url, setUrl] = useState("");
  const [caption, setCaption] = useState("");
  // 正在修改、還沒儲存的說明文字，key 是影片 _id
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () =>
    getReels()
      .then(setReels)
      .catch((err) => setError(err.message));

  useEffect(() => {
    load();
  }, []);

  const run = async (action: () => Promise<unknown>) => {
    setError("");
    setBusy(true);
    try {
      await action();
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    run(async () => {
      await createReel({ url: url.trim(), caption: caption.trim() });
      setUrl("");
      setCaption("");
    });
  };

  const move = (index: number, offset: number) => {
    const ids = reels.map((r) => r._id);
    [ids[index], ids[index + offset]] = [ids[index + offset], ids[index]];
    run(() => reorderReels(ids));
  };

  const captionOf = (reel: Reel) => drafts[reel._id] ?? reel.caption;
  const isChanged = (reel: Reel) => captionOf(reel).trim() !== reel.caption;

  const saveCaption = (reel: Reel) =>
    run(async () => {
      await updateReelCaption(reel._id, captionOf(reel).trim());
      setDrafts(({ [reel._id]: _, ...rest }) => rest);
    });

  const handleDelete = (reel: Reel) => {
    if (!confirm(`確定要從網站移除這支影片嗎？\n（IG 上的影片不會被刪除）`))
      return;
    run(() => deleteReel(reel._id));
  };

  return (
    // pl-[12rem] 讓出左邊固定的側欄，跟其他後台頁面一致
    <div className="w-full pl-[12rem]">
      <section className="sm:p-5 antialiased">
        <p className="px-4 text-xl">IG 影片管理</p>
        <div className="bg-white relative shadow-md sm:rounded-lg overflow-hidden p-4 mt-2">
          <p className="text-sm text-gray-500 mb-4">
            這裡的影片會顯示在「日常隨筆」頁。到 IG
            打開影片，點「⋯」→「複製連結」貼上即可（帳號要是公開的）。
          </p>

          <form onSubmit={handleAdd} className="flex flex-wrap gap-2 mb-4">
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.instagram.com/reel/..."
              className="flex-1 min-w-[16rem] border rounded px-3 py-2"
            />
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="說明文字（顯示在影片下方，可不填）"
              className="flex-1 min-w-[14rem] border rounded px-3 py-2"
            />
            <button
              type="submit"
              disabled={busy || !url.trim()}
              className="px-4 py-2 rounded bg-gray-900 text-white disabled:opacity-40"
            >
              新增
            </button>
          </form>

          {error && <p className="text-red-600 mb-3">{error}</p>}

          <table className="w-full text-left text-sm">
            <thead className="border-b text-gray-500">
              <tr>
                <th className="py-2 w-20">順序</th>
                <th className="py-2">影片</th>
                <th className="py-2">說明文字（顯示在影片下方）</th>
                <th className="py-2 w-12"></th>
              </tr>
            </thead>
            <tbody>
              {reels.map((reel, index) => (
                <tr key={reel._id} className="border-b">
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
                      disabled={busy || index === reels.length - 1}
                      onClick={() => move(index, 1)}
                      className="p-1 disabled:opacity-20"
                    >
                      <FaArrowDown />
                    </button>
                  </td>
                  <td className="py-2">
                    <a
                      href={reelUrl(reel)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-700 underline break-all"
                    >
                      {reelUrl(reel)}
                    </a>
                  </td>
                  <td className="py-2">
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={captionOf(reel)}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [reel._id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && isChanged(reel))
                            saveCaption(reel);
                        }}
                        placeholder="（沒有說明）"
                        className="w-full border rounded px-2 py-1"
                      />
                      {isChanged(reel) && (
                        <button
                          type="button"
                          aria-label="儲存說明"
                          disabled={busy}
                          onClick={() => saveCaption(reel)}
                          className="p-2 text-[#ad864c] hover:text-gray-900"
                        >
                          <FaSave />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="py-2">
                    <button
                      type="button"
                      aria-label="刪除"
                      disabled={busy}
                      onClick={() => handleDelete(reel)}
                      className="p-1 text-gray-500 hover:text-red-600"
                    >
                      <FaTrashAlt />
                    </button>
                  </td>
                </tr>
              ))}
              {reels.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-gray-400">
                    還沒有影片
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
