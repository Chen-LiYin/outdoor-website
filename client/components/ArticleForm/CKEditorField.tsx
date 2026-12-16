import { useEffect, useRef, useState } from "react";
import { CKEditor } from "@ckeditor/ckeditor5-react";
import MarkdownIt from "markdown-it";
import { uploadImage, uploadVideo, MAX_VIDEO_SIZE } from "../../lib/api";
import {
  ClassicEditor,
  Essentials,
  Paragraph,
  Heading,
  RemoveFormat,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  FontSize,
  FontFamily,
  FontColor,
  FontBackgroundColor,
  Alignment,
  Indent,
  IndentBlock,
  BlockQuote,
  HorizontalLine,
  List,
  TodoList,
  Link,
  Image,
  ImageUpload,
  ImageToolbar,
  ImageStyle,
  ImageResize,
  ImageSizeAttributes,
  ImageTextAlternative,
  ImageCaption,
  MediaEmbed,
  AutoMediaEmbed,
  HtmlEmbed,
  Highlight,
  Emoji,
  FindAndReplace,
  SourceEditing,
  PasteFromOffice,
  Fullscreen,
  FileDialogButtonView,
} from "ckeditor5";

// Gemini 回傳的是 Markdown（### 標題、**粗體**、* 清單），要轉成 HTML 才能在 CKEditor 裡顯示成正常排版
const mdParser = new MarkdownIt({ breaks: true, linkify: true });

function aiMarkdownToHtml(markdown: string) {
  return mdParser.render(markdown);
}

// 圖片上傳改走真正的 /api/uploads/image，文章內容只存網址，
// 不要用 Base64UploadAdapter 把整張圖編碼塞進 content（會讓文章 JSON 大到被後端 413 擋掉）
class ServerUploadAdapter {
  loader: any;
  constructor(loader: any) {
    this.loader = loader;
  }
  async upload() {
    const file = await this.loader.file;
    const url = await uploadImage(file);
    return { default: url };
  }
  abort() {}
}

function ServerUploadAdapterPlugin(editor: any) {
  editor.plugins.get("FileRepository").createUploadAdapter = (loader: any) =>
    new ServerUploadAdapter(loader);
}

// ───────── 上傳影片 ─────────
// 工具列的「上傳影片」按鈕：選好檔案後丟一個事件出去，由下面的元件負責上傳（要顯示進度、問設定）
const VIDEO_ICON =
  '<svg viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><rect x="2.5" y="5" width="11" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M13.5 8.5l4-2.3v7.6l-4-2.3z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';

function VideoUploadButtonPlugin(editor: any) {
  editor.ui.componentFactory.add("uploadVideo", (locale: any) => {
    // 型別定義的 mixin 推不出 set/on，實際上有（官方範例就是這樣用）
    const view: any = new FileDialogButtonView(locale);
    view.set({ acceptedType: "video/*", allowMultipleFiles: false, label: "上傳影片", icon: VIDEO_ICON, tooltip: true });
    view.on("done", (_evt: any, files: FileList) => {
      if (files[0]) editor.fire("uploadVideo:file", files[0]);
    });
    return view;
  });
}

/** 讀影片長度（秒）；瀏覽器讀不出來（例如某些 HEVC 格式）就回傳 null，不擋上傳 */
function readVideoDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    const done = (value: number | null) => {
      URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = setTimeout(() => done(null), 4000);
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      clearTimeout(timer);
      done(Number.isFinite(video.duration) ? video.duration : null);
    };
    video.onerror = () => {
      clearTimeout(timer);
      done(null);
    };
    video.src = url;
  });
}

const attr = (v: string | number) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;");

export default function CKEditorField({ onChange, initialData }) {
  const editorRef = useRef<any>(null);
  // 影片上傳狀態：null 沒有在傳；0～1 上傳進度；"processing" 傳完了、Cloudinary 在轉檔
  const [videoStatus, setVideoStatus] = useState<number | "processing" | null>(null);
  const [videoError, setVideoError] = useState("");
  const uploadingVideo = useRef(false);

  const handleVideoFile = async (editor: any, file: File) => {
    if (uploadingVideo.current) {
      alert("上一支影片還在上傳，等它完成再傳下一支");
      return;
    }
    setVideoError("");
    if (file.size > MAX_VIDEO_SIZE) {
      setVideoError(`影片太大（${Math.round(file.size / 1024 / 1024)}MB），上限是 100MB。可以先剪短，或改放 YouTube 再用「插入媒體」嵌入`);
      return;
    }
    const duration = await readVideoDuration(file);
    if (
      duration != null &&
      duration > 60 &&
      !confirm(`這支影片有 ${Math.round(duration)} 秒。超過 1 分鐘的影片建議放 YouTube（不佔 Cloudinary 的流量額度），還是要上傳嗎？`)
    ) {
      return;
    }
    // 像 GIF 一樣靜音自動循環（適合風景短片），或一般影片（點了才播、有聲音）
    const loop = confirm(
      "要設成像 GIF 一樣「靜音、自動循環播放」嗎？\n\n確定：靜音自動循環（適合瀑布、雲海這類風景短片）\n取消：一般影片（讀者按播放才開始、有聲音）",
    );

    uploadingVideo.current = true;
    setVideoStatus(0);
    try {
      const video = await uploadVideo(file, (ratio) => setVideoStatus(ratio >= 1 ? "processing" : ratio));
      const playback = loop ? 'autoplay muted loop playsinline' : 'controls playsinline preload="metadata"';
      const html =
        `<video src="${attr(video.url)}" poster="${attr(video.poster)}" width="${attr(video.width)}" height="${attr(video.height)}" ${playback} ` +
        'style="display:block;width:100%;height:auto;border-radius:6px;"></video>';
      // 游標停在另一個「嵌入 HTML」上時，執行指令會「取代」它的內容，所以先把游標移到它後面
      const selected = editor.model.document.selection.getSelectedElement();
      if (selected?.name === "rawHtml") {
        editor.model.change((writer: any) => writer.setSelection(selected, "after"));
      }
      editor.execute("htmlEmbed", html);
      editor.editing.view.focus();
    } catch (err: any) {
      setVideoError(err?.message ?? "影片上傳失敗，請稍後再試");
    } finally {
      uploadingVideo.current = false;
      setVideoStatus(null);
    }
  };
  // 上傳中離開頁面（重新整理、按上一頁），影片會傳到一半就斷掉，先跳提醒
  useEffect(() => {
    if (videoStatus === null) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [videoStatus === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleVideoRef = useRef(handleVideoFile);
  handleVideoRef.current = handleVideoFile;
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error ?? "AI 生成失敗");
      }

      const editor = editorRef.current;
      if (editor) {
        const html = aiMarkdownToHtml(data.text);
        const viewFragment = editor.data.processor.toView(html);
        const modelFragment = editor.data.toModel(viewFragment);
        // 固定插入在文件最尾端，而不是用「目前游標位置」——
        // 這樣每次生成都會接續在之前的內容後面，不會蓋掉先前已經生成好的東西
        editor.model.change((writer) => {
          const root = editor.model.document.getRoot();
          const endPosition = writer.createPositionAt(root, "end");
          editor.model.insertContent(modelFragment, endPosition);
        });
        onChange(editor.getData());
      }

      if (data.truncated) {
        setError("內容太長被截斷了，建議把需求拆成幾段分次生成，或縮短要求的篇幅");
      }
    } catch (err: any) {
      setError(err?.message ?? "AI 生成失敗，請稍後再試");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-2 flex gap-2">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleGenerate();
            }
          }}
          placeholder="跟 AI 說你想寫什麼內容，例如：幫我寫一段合歡山秋季賞楓的介紹"
          className="flex-1 rounded-md border-0 px-3 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6"
        />
        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading || !prompt.trim()}
          className="shrink-0 rounded-md bg-[#b04c1e] px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-amber-700 disabled:opacity-40"
        >
          {loading ? "生成中…" : "AI 生成並插入"}
        </button>
      </div>
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
      {/* 影片上傳進度：固定在畫面右下角，文章很長、捲到下面也看得到 */}
      {videoStatus !== null && (
        <div
          role="status"
          className="fixed bottom-20 right-4 z-[60] w-80 max-w-[calc(100vw-2rem)] rounded-lg bg-white px-4 py-3 text-sm text-gray-800 shadow-lg ring-1 ring-black/10"
        >
          <p className="mb-1 font-semibold">🎬 上傳影片</p>
          {videoStatus === "processing"
            ? "影片已上傳，Cloudinary 正在轉檔壓縮（30 秒的影片大約要十幾秒到 1 分鐘）…"
            : `影片上傳中… ${Math.round(videoStatus * 100)}%`}
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-200">
            <div
              className={`h-full bg-[#b04c1e] transition-all ${videoStatus === "processing" ? "w-full animate-pulse" : ""}`}
              style={videoStatus === "processing" ? undefined : { width: `${Math.round(videoStatus * 100)}%` }}
            />
          </div>
        </div>
      )}
      {/* 影片的錯誤訊息也放右下角：文章捲到下面時，放在編輯器上方會看不到 */}
      {videoError && videoStatus === null && (
        <div
          role="alert"
          className="fixed bottom-20 right-4 z-[60] w-80 max-w-[calc(100vw-2rem)] rounded-lg bg-white px-4 py-3 text-sm text-red-700 shadow-lg ring-1 ring-red-200"
        >
          <div className="flex items-start gap-2">
            <p className="flex-1">
              <span className="block font-semibold">🎬 影片沒有上傳成功</span>
              {videoError}
            </p>
            <button
              type="button"
              onClick={() => setVideoError("")}
              aria-label="關閉"
              className="shrink-0 rounded p-0.5 text-gray-400 hover:text-gray-700"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <CKEditor
        editor={ClassicEditor}
        data={initialData ?? ""}
        onReady={(editor) => {
          editorRef.current = editor;
          // 文章很長往下捲時，CKEditor 的工具列本來就會黏在畫面最上面，
          // 但網站的導覽列也黏在最上面（z-index 比較高），工具列就被蓋住看不到了。
          // 這裡量導覽列的高度，讓工具列改黏在導覽列正下方；視窗大小改變時重新量一次
          const syncOffset = () => {
            const nav = document.getElementById("site-nav");
            const top = nav ? nav.getBoundingClientRect().height : 0;
            editor.ui.viewportOffset = { ...editor.ui.viewportOffset, top };
          };
          syncOffset();
          window.addEventListener("resize", syncOffset);
          (editor as any).on("destroy", () => window.removeEventListener("resize", syncOffset));
          // 工具列「上傳影片」選好檔案後
          (editor as any).on("uploadVideo:file", (_evt: any, file: File) => handleVideoRef.current(editor, file));
          // 直接把影片拖進編輯器、或複製貼上：CKEditor 本身只處理圖片，影片會被默默丟掉，
          // 這裡攔下來走同一套上傳流程（priority high：比內建的貼上處理先執行）
          (editor.editing.view.document as any).on(
            "clipboardInput",
            (evt: any, data: any) => {
              const files: File[] = Array.from(data.dataTransfer?.files ?? []);
              const video = files.find(
                (f) => f.type.startsWith("video/") || /\.(mov|mp4|m4v|webm|avi|mkv)$/i.test(f.name),
              );
              if (!video) return;
              evt.stop();
              // 拖曳時插在放開滑鼠的位置
              if (data.targetRanges?.length) {
                const range = editor.editing.mapper.toModelRange(data.targetRanges[0]);
                editor.model.change((writer: any) => writer.setSelection(range));
              }
              handleVideoRef.current(editor, video);
            },
            { priority: "high" },
          );
        }}
        config={{
          licenseKey: "GPL",
          plugins: [
            Essentials,
            Paragraph,
            Heading,
            RemoveFormat,
            Bold,
            Italic,
            Underline,
            Strikethrough,
            FontSize,
            FontFamily,
            FontColor,
            FontBackgroundColor,
            Alignment,
            Indent,
            IndentBlock,
            BlockQuote,
            HorizontalLine,
            List,
            TodoList,
            Link,
            Image,
            ImageUpload,
            ImageToolbar,
            ImageStyle,
            ImageResize,
            ImageSizeAttributes,
            ImageTextAlternative,
            ImageCaption,
            ServerUploadAdapterPlugin,
            VideoUploadButtonPlugin,
            MediaEmbed,
            AutoMediaEmbed,
            HtmlEmbed,
            Highlight,
            Emoji,
            FindAndReplace,
            SourceEditing,
            PasteFromOffice,
            Fullscreen,
          ],
          toolbar: [
            "heading",
            "removeFormat",
            "|",
            "bold",
            "italic",
            "underline",
            "strikethrough",
            "highlight",
            "|",
            "fontSize",
            "fontFamily",
            "fontColor",
            "fontBackgroundColor",
            "|",
            "alignment",
            "outdent",
            "indent",
            "|",
            "bulletedList",
            "numberedList",
            "todoList",
            "|",
            "link",
            "uploadImage",
            "uploadVideo",
            "mediaEmbed",
            "htmlEmbed",
            "|",
            "blockQuote",
            "horizontalLine",
            "emoji",
            "|",
            "findAndReplace",
            "sourceEditing",
            "fullscreen",
            "|",
            "undo",
            "redo",
          ],
          heading: {
            options: [
              { model: "paragraph", title: "Paragraph", class: "ck-heading_paragraph" },
              { model: "heading1", view: "h1", title: "Heading 1", class: "ck-heading_heading1" },
              { model: "heading2", view: "h2", title: "Heading 2", class: "ck-heading_heading2" },
              { model: "heading3", view: "h3", title: "Heading 3", class: "ck-heading_heading3" },
            ],
          },
          fontFamily: {
            options: [
              "default",
              "Arial, Helvetica, sans-serif",
              "Comic Sans MS, cursive",
              "Courier New, Courier, monospace",
              "Tahoma, Geneva, sans-serif",
              "Times New Roman, Times, serif",
              "Verdana, Geneva, sans-serif",
            ],
            supportAllValues: true,
          },
          mediaEmbed: {
            // 存檔時把 iframe 直接存進文章 HTML，文章頁才顯示得出來
            //（預設只存 <oembed url>，前台還要另外寫程式轉換，YouTube 等影片在文章頁會是空白）
            previewsInData: true,
            extraProviders: [
              {
                // Google 我的地圖（My Maps）：貼上分享連結（.../maps/d/edit?mid=xxx 或 /viewer?mid=xxx）就會嵌入
                // 地圖要設定成「知道連結的任何人都能查看」，讀者才看得到
                name: "googleMyMaps",
                url: /^(?:www\.)?google\.[a-z.]+\/maps\/d\/(?:u\/\d+\/)?(?:edit|viewer|embed)\?(?:.*&)?mid=([\w-]+)/,
                html: (match: RegExpMatchArray) =>
                  '<div style="position:relative;padding-bottom:75%;height:0;">' +
                  `<iframe src="https://www.google.com/maps/d/embed?mid=${match[1]}" ` +
                  'style="position:absolute;width:100%;height:100%;top:0;left:0;border:0;" ' +
                  'loading="lazy" allowfullscreen></iframe></div>',
              },
            ],
          },
          htmlEmbed: {
            // 編輯器裡直接顯示嵌入內容的樣子（上傳的影片看得到畫面，而不是一堆 HTML 原始碼）。
            // 不另外過濾 HTML：只有管理者能編輯文章，內容都是自己貼的
            showPreviews: true,
            sanitizeHtml: (html: string) => ({ html, hasChanged: false }),
          },
          image: {
            // toggleImageCaption：點圖片後按「註解」按鈕，圖片下方會出現一行可以輸入說明文字的欄位
            toolbar: [
              "toggleImageCaption",
              "imageTextAlternative",
              "|",
              "imageStyle:block",
              "imageStyle:alignLeft",
              "imageStyle:alignRight",
              "|",
              "resizeImage",
            ],
            styles: {
              // block：圖片單獨一行、置中（文章裡大部分照片用這個最好讀）
              options: ["block", "alignLeft", "alignRight"],
            },
            resizeUnit: "px",
            upload: {
              // CKEditor 預設只認 jpeg/png/gif/bmp/webp/tiff，iPhone 拍照的 .heic/.heif 要另外加進白名單才選得到
              types: ["jpeg", "png", "gif", "bmp", "webp", "tiff", "heic", "heif"],
            },
          },
        }}
        onChange={(_event, editor) => {
          const data = editor.getData();
          onChange(data);
        }}
      />
    </div>
  );
}
