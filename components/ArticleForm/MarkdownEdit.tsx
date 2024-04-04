import dynamic from "next/dynamic";
import { useState } from "react";
import MarkdownIt from "markdown-it";
import "react-markdown-editor-lite/lib/index.css";

const importEditor = () =>
  import("react-markdown-editor-lite").then((res) => {
    const Editor = res.default;
    Editor.use(mdParser);
    return Editor;
  });

const MdEditor = dynamic(importEditor, {
  ssr: false,
});

const mdParser = new MarkdownIt({
  html: true,
  breaks: true,
  linkify: true,
  typographer: true,
});

// 處理圖片上傳
function onImageUpload(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (data) => {
      resolve(data.target.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function MyMarkdownEditor() {
  const [markdown, setMarkdown] = useState("");

  return (
    <div>
      <MdEditor
        style={{ height: "500px" }}
        className=" rounded-md"
        onImageUpload={onImageUpload}
        shortcuts="true"
        syncScrollMode="rightFollowLeft"
        renderHTML={(text) => mdParser.render(text)}
      />
    </div>
  );
}
