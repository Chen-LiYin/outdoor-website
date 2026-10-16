import React, { useState } from "react";
import { FaArrowUp, FaArrowDown, FaTrashAlt, FaSave } from "react-icons/fa";
import { createTag, updateTag, deleteTag, reorderTags, Tag } from "../../lib/api";
import { useTags, TagChip, DEFAULT_TAG_COLOR } from "../../lib/tags";

// 常用顏色，點一下就套用；也可以用旁邊的取色器自己選
const PRESET_COLORS = [
  "#ad864c",
  "#b04c1e",
  "#4a7c59",
  "#2f6690",
  "#7b4f9d",
  "#c2185b",
  "#5f6b73",
];

interface Draft {
  label: string;
  color: string;
}

function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      {PRESET_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          aria-label={`選擇顏色 ${color}`}
          onClick={() => onChange(color)}
          className={`w-5 h-5 rounded-full border-2 ${
            value.toLowerCase() === color ? "border-gray-900" : "border-white"
          }`}
          style={{ backgroundColor: color }}
        />
      ))}
      <input
        type="color"
        aria-label="自訂顏色"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-7 h-7 ml-1 cursor-pointer bg-transparent"
      />
    </div>
  );
}

export default function TagTable() {
  const { tags, reloadTags } = useTags();
  const [newTag, setNewTag] = useState<Draft>({ label: "", color: DEFAULT_TAG_COLOR });
  // 正在編輯、還沒儲存的標籤，key 是標籤 _id
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<unknown>) => {
    setError("");
    setBusy(true);
    try {
      await action();
      await reloadTags();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const draftOf = (tag: Tag): Draft => drafts[tag._id] ?? { label: tag.label, color: tag.color };

  const setDraft = (tag: Tag, patch: Partial<Draft>) =>
    setDrafts((prev) => ({ ...prev, [tag._id]: { ...draftOf(tag), ...patch } }));

  const isChanged = (tag: Tag) => {
    const draft = drafts[tag._id];
    return Boolean(draft) && (draft.label.trim() !== tag.label || draft.color !== tag.color);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTag.label.trim()) return;
    run(async () => {
      await createTag({ label: newTag.label.trim(), color: newTag.color });
      setNewTag({ label: "", color: newTag.color });
    });
  };

  const handleSave = (tag: Tag) =>
    run(async () => {
      const draft = draftOf(tag);
      await updateTag(tag._id, { label: draft.label.trim(), color: draft.color });
      setDrafts(({ [tag._id]: _, ...rest }) => rest);
    });

  const handleDelete = (tag: Tag) => {
    if (!confirm(`確定要刪除標籤「${tag.label}」嗎？`)) return;
    run(() => deleteTag(tag._id));
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const ids = tags.map((t) => t._id);
    const target = index + direction;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    run(() => reorderTags(ids));
  };

  const deleteBlockedReason = (tag: Tag) => {
    if (tag.protected) return "網站頁面會用到這個標籤，不能刪除";
    if (tag.articleCount > 0) return `還有 ${tag.articleCount} 篇文章使用這個標籤`;
    return "";
  };

  return (
    <div className=" w-full pl-[12rem] ">
      <section className="sm:p-5 antialiased">
        <div>
          <p className="px-4 text-xl">標籤管理</p>
          <div className="bg-white relative shadow-md sm:rounded-lg overflow-hidden">
            {/* 新增標籤 */}
            <form
              onSubmit={handleCreate}
              className="flex flex-col md:flex-row md:items-center gap-3 p-4 border-b"
            >
              <input
                type="text"
                placeholder="新標籤名稱，例如：歐洲行"
                value={newTag.label}
                onChange={(e) => setNewTag({ ...newTag, label: e.target.value })}
                className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg block w-full md:w-64 p-2"
              />
              <ColorPicker
                value={newTag.color}
                onChange={(color) => setNewTag({ ...newTag, color })}
              />
              {newTag.label.trim() && (
                <TagChip label={newTag.label.trim()} color={newTag.color} />
              )}
              <button
                type="submit"
                disabled={busy || !newTag.label.trim()}
                className="md:ml-auto text-black bg-[#f6c68a] hover:bg-[#f9be77] disabled:opacity-50 font-medium rounded-lg text-sm px-4 py-2"
              >
                新增標籤
              </button>
            </form>

            {error && <p className="px-4 pt-3 text-sm text-red-600">{error}</p>}

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-center text-gray-500">
                <thead className="text-base text-gray-700 bg-gray-50">
                  <tr>
                    <th scope="col" className="px-2 py-4">順序</th>
                    <th scope="col" className="px-2 py-3">預覽</th>
                    <th scope="col" className="px-2 py-3">名稱</th>
                    <th scope="col" className="px-2 py-3">顏色</th>
                    <th scope="col" className="px-2 py-3">文章數</th>
                    <th scope="col" className="px-2 py-3">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {tags.map((tag, index) => {
                    const draft = draftOf(tag);
                    const blockedReason = deleteBlockedReason(tag);
                    return (
                      <tr key={tag._id} className="border-b hover:bg-slate-50">
                        <td className="px-2 py-3">
                          <div className="flex justify-center gap-1">
                            <button
                              type="button"
                              aria-label="往上移"
                              disabled={busy || index === 0}
                              onClick={() => handleMove(index, -1)}
                              className="p-1 rounded hover:bg-gray-200 disabled:opacity-30"
                            >
                              <FaArrowUp />
                            </button>
                            <button
                              type="button"
                              aria-label="往下移"
                              disabled={busy || index === tags.length - 1}
                              onClick={() => handleMove(index, 1)}
                              className="p-1 rounded hover:bg-gray-200 disabled:opacity-30"
                            >
                              <FaArrowDown />
                            </button>
                          </div>
                        </td>
                        <td className="px-2 py-3">
                          <TagChip label={draft.label || tag.label} color={draft.color} />
                        </td>
                        <td className="px-2 py-3">
                          <input
                            type="text"
                            value={draft.label}
                            onChange={(e) => setDraft(tag, { label: e.target.value })}
                            onKeyDown={(e) => e.key === "Enter" && isChanged(tag) && handleSave(tag)}
                            className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg w-40 p-1.5"
                          />
                        </td>
                        <td className="px-2 py-3">
                          <div className="flex justify-center">
                            <ColorPicker
                              value={draft.color}
                              onChange={(color) => setDraft(tag, { color })}
                            />
                          </div>
                        </td>
                        <td className="px-2 py-3">{tag.articleCount}</td>
                        <td className="px-2 py-3 whitespace-nowrap">
                          <div className="flex justify-center gap-3">
                            <button
                              type="button"
                              title="儲存"
                              disabled={busy || !isChanged(tag) || !draft.label.trim()}
                              onClick={() => handleSave(tag)}
                              className="text-[#885f58] hover:text-black disabled:opacity-30"
                            >
                              <FaSave />
                            </button>
                            <button
                              type="button"
                              title={blockedReason || "刪除"}
                              disabled={busy || Boolean(blockedReason)}
                              onClick={() => handleDelete(tag)}
                              className="text-red-700 hover:text-red-900 disabled:opacity-30 disabled:cursor-not-allowed"
                            >
                              <FaTrashAlt />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="px-4 py-3 text-xs text-gray-500">
              改名稱或顏色後按儲存，所有文章上的標籤會一起更新。還有文章在用的標籤不能刪除，滑鼠移到垃圾桶上可以看原因。
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
