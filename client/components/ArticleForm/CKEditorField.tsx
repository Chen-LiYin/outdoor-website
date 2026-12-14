import { useRef, useState } from "react";
import { CKEditor } from "@ckeditor/ckeditor5-react";
import MarkdownIt from "markdown-it";
import { uploadImage } from "../../lib/api";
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

export default function CKEditorField({ onChange, initialData }) {
  const editorRef = useRef<any>(null);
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
