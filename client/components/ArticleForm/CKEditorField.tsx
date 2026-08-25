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
          image: {
            toolbar: ["imageStyle:alignLeft", "imageStyle:alignRight", "|", "imageTextAlternative", "resizeImage"],
            styles: {
              options: ["alignLeft", "alignRight"],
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
