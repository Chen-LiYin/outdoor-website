import React, { useEffect, useState } from "react";
import { FaArrowUp, FaArrowDown, FaTrashAlt, FaSave } from "react-icons/fa";
import {
  getVideos,
  createVideo,
  updateVideoTitle,
  deleteVideo,
  reorderVideos,
  youtubeThumbnail,
  youtubeWatchUrl,
  Video,
} from "../../lib/api";

// 管理「山行頻道」頁的 YouTube 影片：貼網址新增、改標題、調順序、刪除
export default function VedioTable() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  // 正在修改、還沒儲存的標題，key 是影片 _id
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () =>
    getVideos()
      .then(setVideos)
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
    if (!url.trim() || !title.trim()) return;
    run(async () => {
      await createVideo({ url: url.trim(), title: title.trim() });
      setUrl("");
      setTitle("");
    });
  };

  const titleOf = (video: Video) => drafts[video._id] ?? video.title;
  const isChanged = (video: Video) =>
    titleOf(video).trim() !== video.title && titleOf(video).trim() !== "";

  const saveTitle = (video: Video) =>
    run(async () => {
      await updateVideoTitle(video._id, titleOf(video).trim());
      setDrafts(({ [video._id]: _, ...rest }) => rest);
    });

  const move = (index: number, offset: number) => {
    const ids = videos.map((v) => v._id);
    [ids[index], ids[index + offset]] = [ids[index + offset], ids[index]];
    run(() => reorderVideos(ids));
  };

  const handleDelete = (video: Video) => {
    if (!confirm(`確定要從網站移除「${video.title}」嗎？\n（YouTube 上的影片不會被刪除）`)) return;
    run(() => deleteVideo(video._id));
  };

  return (
    // pl-[12rem] 讓出左邊固定的側欄，跟其他後台頁面一致
    <div className="w-full pl-[12rem]">
      <section className="sm:p-5 antialiased">
        <p className="px-4 text-xl">頻道管理</p>
        <div className="bg-white relative shadow-md sm:rounded-lg overflow-hidden p-4 mt-2">
          <p className="text-sm text-gray-500 mb-4">
            這裡的影片會顯示在「山行頻道」頁。到 YouTube 影片按「分享」→「複製」，或直接複製網址列的網址貼上即可。
          </p>

          <form onSubmit={handleAdd} className="flex flex-wrap gap-2 mb-4">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="flex-1 min-w-[16rem] border rounded px-3 py-2"
            />
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="影片標題（例如：石山秀湖上卑南主）"
              className="flex-1 min-w-[14rem] border rounded px-3 py-2"
            />
            <button
              type="submit"
              disabled={busy || !url.trim() || !title.trim()}
              className="px-4 py-2 rounded bg-[#f6c68a] hover:bg-[#f9be77] text-black disabled:opacity-40"
            >
              新增影片
            </button>
          </form>

          {error && <p className="text-red-600 mb-3">{error}</p>}

          <table className="w-full text-left text-sm">
            <thead className="border-b text-gray-500">
              <tr>
                <th className="py-2 w-20">順序</th>
                <th className="py-2 w-40">影片</th>
                <th className="py-2">標題</th>
                <th className="py-2 w-12"></th>
              </tr>
            </thead>
            <tbody>
              {videos.map((video, index) => (
                <tr key={video._id} className="border-b">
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
                      disabled={busy || index === videos.length - 1}
                      onClick={() => move(index, 1)}
                      className="p-1 disabled:opacity-20"
                    >
                      <FaArrowDown />
                    </button>
                  </td>
                  <td className="py-2">
                    <a href={youtubeWatchUrl(video.videoId)} target="_blank" rel="noopener noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={youtubeThumbnail(video.videoId)}
                        alt={video.title}
                        className="w-32 rounded"
                        loading="lazy"
                      />
                    </a>
                  </td>
                  <td className="py-2">
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={titleOf(video)}
                        onChange={(e) =>
                          setDrafts((prev) => ({ ...prev, [video._id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && isChanged(video)) saveTitle(video);
                        }}
                        className="w-full border rounded px-2 py-1"
                      />
                      {isChanged(video) && (
                        <button
                          type="button"
                          aria-label="儲存標題"
                          disabled={busy}
                          onClick={() => saveTitle(video)}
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
                      onClick={() => handleDelete(video)}
                      className="p-1 text-gray-500 hover:text-red-600"
                    >
                      <FaTrashAlt />
                    </button>
                  </td>
                </tr>
              ))}
              {videos.length === 0 && (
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
