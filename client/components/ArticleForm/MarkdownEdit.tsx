import dynamic from "next/dynamic";
import "ckeditor5/ckeditor5.css";
import "ckeditor5/ckeditor5-content.css";

const CKEditorField = dynamic(() => import("./CKEditorField"), {
  ssr: false,
});

export default function MyMarkdownEditor({ onChange, initialData }) {
  return (
    <div>
      <CKEditorField onChange={onChange} initialData={initialData} />
    </div>
  );
}
