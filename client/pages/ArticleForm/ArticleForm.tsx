import React, { useState, useEffect } from "react";
import { requireAdminPage } from "../../lib/requireAdmin";
import { useRouter } from "next/router";
import MarkdownEdit from "../../components/ArticleForm/MarkdownEdit";
import PlacesEditor from "../../components/ArticleForm/PlacesEditor";
import { MapPlace, getArticlePlaces } from "../../lib/articlePlaces";
import DatePicker from "react-datepicker";
import { MdPhotoSizeSelectActual, MdDelete } from "react-icons/md";
import { FaMapLocationDot } from "react-icons/fa6";
import "react-datepicker/dist/react-datepicker.css";
import { FaCalendarAlt } from "react-icons/fa";
import { IoReturnUpBackOutline } from "react-icons/io5";
import Select, { StylesConfig } from "react-select";
import chroma from "chroma-js";
import { ColourOption } from "../../public/data/color";
import { useTags, DEFAULT_TAG_COLOR } from "../../lib/tags";
import {
  getArticle,
  createArticle,
  updateArticle,
  uploadImage,
  uploadGpx,
} from "../../lib/api";

//tag options 客製樣式
const customStyles: StylesConfig<ColourOption, true> = {
  control: (styles) => ({
    ...styles,
    backgroundColor: "white",
    ":focus-within": {
      border: "1px solid black", // 在 focus 時修改邊框顏色為黑色
    },
  }),
  option: (styles, { data, isDisabled, isFocused, isSelected }) => {
    const color = chroma(data.color);
    return {
      ...styles,
      backgroundColor: isDisabled
        ? undefined
        : isSelected
          ? data.color
          : isFocused
            ? color.alpha(0.1).css()
            : undefined,
      color: isDisabled
        ? "#ccc"
        : isSelected
          ? chroma.contrast(color, "white") > 2
            ? "white"
            : "black"
          : data.color,
      cursor: isDisabled ? "not-allowed" : "default",

      ":active": {
        ...styles[":active"],
        backgroundColor: !isDisabled
          ? isSelected
            ? data.color
            : color.alpha(0.3).css()
          : undefined,
      },
    };
  },
  multiValue: (styles, { data }) => {
    const color = chroma(data.color);
    return {
      ...styles,
      backgroundColor: color.alpha(0.1).css(),
      borderRadius: "50px",
    };
  },
  multiValueLabel: (styles, { data }) => ({
    ...styles,
    color: data.color,
    borderRadius: "50px",
  }),
  multiValueRemove: (styles, { data }) => ({
    ...styles,
    color: data.color,
    ":hover": {
      backgroundColor: data.color,
      color: "white",
      borderRadius: "50px",
    },
  }),
};

// 沒登入的人會在伺服器端就被導去登入頁
export const getServerSideProps = requireAdminPage;

export default function ArticleForm() {
  const router = useRouter();
  const articleId = typeof router.query.id === "string" ? router.query.id : null;
  const isEditMode = Boolean(articleId);

  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const { tags } = useTags();
  // 只存選了哪些 value；label / 顏色從標籤清單即時對應，標籤比文章晚載入也會顯示正確名稱
  const [selectedTagValues, setSelectedTagValues] = useState<string[]>([]);
  const [selectedPhotoFile, setSelectedPhotoFile] = useState(null); // 預覽用網址
  const [photoFile, setPhotoFile] = useState<File | null>(null); // 真正要上傳的檔案
  const [markdownContent, setMarkdownContent] = useState("");
  const [initialContent, setInitialContent] = useState<string | null>(
    isEditMode ? null : "",
  );
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [selectedGpxFile, setSelectedGpxFile] = useState(null); // 顯示用檔名
  const [gpxFile, setGpxFile] = useState<File | null>(null); // 真正要上傳的檔案
  const [existingImage, setExistingImage] = useState<string | null>(null);
  const [existingGpx, setExistingGpx] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [loadingArticle, setLoadingArticle] = useState(isEditMode);
  const [places, setPlaces] = useState<MapPlace[]>([]); // 文章地圖的地點
  const [slug, setSlug] = useState(""); // 網址代稱：/posts/代稱
  // 只能用英文小寫、數字和「-」（跟後端的規則一樣），不能是 24 碼英數字（會跟文章 id 混淆）
  const slugError =
    slug && (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || /^[0-9a-f]{24}$/.test(slug))
      ? "只能用英文小寫、數字和「-」，例如 dolomites-autumn-road-trip"
      : "";

  // 編輯模式：載入既有文章資料
  useEffect(() => {
    if (!articleId) return;
    getArticle(articleId)
      .then((article) => {
        setTitle(article.title);
        setSummary(article.summary);
        setSlug(article.slug ?? "");
        setStartDate(new Date(article.start_date));
        setEndDate(new Date(article.end_date));
        setSelectedTagValues(article.tags);
        setSelectedPhotoFile(article.image);
        setExistingImage(article.image);
        if (article.gpx_file) {
          setSelectedGpxFile(article.gpx_file.split("/").pop());
          setExistingGpx(article.gpx_file);
        }
        setInitialContent(article.content);
        setMarkdownContent(article.content);
        setPlaces(getArticlePlaces(article));
      })
      .catch((err) => setFormError(err.message))
      .finally(() => setLoadingArticle(false));
  }, [articleId]);

  //即時預覽照片
  const handlePhotoFileChange = (event) => {
    const Photofile = event.target.files[0];

    if (Photofile) {
      // 使用 URL.createObjectURL 創建文件的 URL
      const PhotofileUrl = URL.createObjectURL(Photofile);
      setSelectedPhotoFile(PhotofileUrl);
      setPhotoFile(Photofile);
    }
  };
  const handleRemovePhotoFile = () => {
    setSelectedPhotoFile(null);
    setPhotoFile(null);
  };

  //管理gpxfile url
  const handleGpxFileChange = (event) => {
    const gpx = event.target.files[0];

    if (gpx) {
      setSelectedGpxFile(gpx.name);
      setGpxFile(gpx);
    }
  };
  const handleRemoveGpxFile = () => {
    setSelectedGpxFile(null);
    setGpxFile(null);
  };

  //tag options（在後台「標籤管理」新增的標籤會自動出現在這裡）
  const options = tags.map(({ value, label, color }) => ({ value, label, color }));
  const selectedTags = selectedTagValues.map(
    (value) =>
      options.find((o) => o.value === value) ?? {
        value,
        label: value,
        color: DEFAULT_TAG_COLOR,
      },
  );

  //捕獲tag的變化
  const handleTagChange = (selectedOptions) => {
    setSelectedTagValues(selectedOptions.map((o) => o.value));
  };
  //捕獲內文內容
  const handleMarkdownChange = (content) => {
    setMarkdownContent(content); // 更新狀態
  };

  const handleSubmit = async (
    event: React.MouseEvent,
    status: "draft" | "published",
  ) => {
    event.preventDefault();
    setFormError("");

    if (!title.trim() || !summary.trim() || !startDate || !endDate) {
      setFormError("請填寫標題、摘要與時間");
      return;
    }
    if (slugError) {
      setFormError(`網址代稱格式不對：${slugError}`);
      return;
    }
    if (!photoFile && !existingImage) {
      setFormError("請上傳封面照片");
      return;
    }

    setSubmitting(true);
    try {
      const imageUrl = photoFile ? await uploadImage(photoFile) : existingImage;
      const gpxUrl = gpxFile
        ? await uploadGpx(gpxFile)
        : existingGpx || undefined;

      const payload = {
        title,
        summary,
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
        image: imageUrl,
        tags: selectedTagValues,
        gpx_file: gpxUrl,
        content: markdownContent,
        status,
        places,
        slug,
      };

      if (isEditMode) {
        await updateArticle(articleId, payload);
      } else {
        await createArticle(payload);
      }
      router.push("/Dashboard/Dashboard?tab=文章管理");
    } catch (err: any) {
      setFormError(err.message ?? "儲存失敗，請稍後再試");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="mx-6 flex flex-col justify-center items-center ">
      <div className="mt-6 mx-auto lg:w-[1000px] md:w-[800px]">
        <div className="space-y-12">
          <div className="border-b border-gray-900/10 pb-12">
            <a
              href="/Dashboard/Dashboard?tab=文章管理"
              className="flex items-center hover:text-gray-400 cursor-pointer"
            >
              <IoReturnUpBackOutline className="w-7 h-7  m-2 " />
              返回
            </a>

            <h2 className="text-2xl font-semibold leading-7 text-gray-900">
              {isEditMode ? "編輯文章" : "新增文章"}
            </h2>
            <p className="mt-1 text-sm leading-6 text-gray-600">
              快來分享讚讚的文章吧
            </p>
            <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-6">
              {/* 標題  */}
              <div className="sm:col-span-4">
                <label
                  htmlFor="username"
                  className="block text-lg font-medium leading-6 text-gray-900"
                >
                  標題
                </label>
                <div className="mt-2">
                  <div className="flex rounded-md shadow-sm ring-1 ring-inset ring-gray-300  sm:max-w-md">
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="block px-3 py-2 flex-1  bg-transparent  text-gray-900   sm:text-sm sm:leading-6"
                      placeholder=""
                    />
                  </div>
                </div>
              </div>
              {/* 網址代稱 */}
              <div className="col-span-full">
                <label
                  htmlFor="slug"
                  className="block text-lg font-medium leading-6 text-gray-900"
                >
                  網址代稱
                </label>
                <p className="text-sm leading-6 text-gray-600">
                  文章的網址，用英文小寫和「-」，例如 dolomites-autumn-road-trip。
                  發布後盡量不要再改（改了舊網址不會自動轉過來）；留空就用文章 id 當網址
                </p>
                <div className="mt-2 flex flex-wrap items-center rounded-md shadow-sm ring-1 ring-inset ring-gray-300 sm:max-w-xl">
                  <span className="pl-3 text-sm text-gray-500 select-none">
                    jerrysdiary.com/posts/
                  </span>
                  <input
                    id="slug"
                    type="text"
                    value={slug}
                    onChange={(e) =>
                      // 空白自動換成「-」、大寫轉小寫，打起來比較順
                      setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"))
                    }
                    spellCheck={false}
                    autoComplete="off"
                    className="block min-w-0 flex-1 bg-transparent px-1 py-2 text-gray-900 sm:text-sm sm:leading-6"
                    placeholder="dolomites-autumn-road-trip"
                  />
                </div>
                {slugError && <p className="mt-1 text-sm text-red-600">{slugError}</p>}
              </div>
              {/* 摘要 */}
              <div className="col-span-full">
                <label className="block text-lg font-medium leading-6 text-gray-900">
                  摘要
                </label>
                <p className=" text-sm leading-6 text-gray-600">大約300字</p>
                <div className="mt-2">
                  <textarea
                    rows={4}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    className="block p-3 w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset  sm:text-sm sm:leading-6"
                  />
                </div>
              </div>
              {/* 日期 */}
              <div className="col-span-full">
                <label className="block text-lg mb-2 font-medium leading-6 text-gray-900">
                  時間
                </label>
                <div className="items-center flex">
                  <div className="relative ">
                    <div className="absolute inset-y-0 px-3 start-0 flex items-center  pointer-events-none">
                      <FaCalendarAlt
                        className="mx-auto h-4 w-4 z-10 text-gray-300"
                        aria-hidden="true"
                      />
                    </div>
                    <DatePicker
                      selected={startDate}
                      onChange={(date) => setStartDate(date)}
                      selectsStart
                      startDate={startDate}
                      endDate={endDate}
                      className="bg-gray-50 border px-8 border-gray-300  text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full py-2  "
                      placeholderText="開始日期"
                    />
                  </div>
                  <span className="mx-2 text-gray-500">to</span>
                  <div className="relative">
                    <div className="absolute inset-y-0 px-3 start-0 flex items-center ps-3 pointer-events-none">
                      <FaCalendarAlt
                        className="mx-auto h-4 w-4 z-10 text-gray-300"
                        aria-hidden="true"
                      />
                    </div>
                    <DatePicker
                      selected={endDate}
                      onChange={(date) => setEndDate(date)}
                      selectsEnd
                      startDate={startDate}
                      endDate={endDate}
                      minDate={startDate}
                      className="bg-gray-50 border px-8 border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full py-2"
                      placeholderText="結束日期"
                    />
                  </div>
                </div>
              </div>
              {/* 標籤 */}
              <div className="col-span-full">
                <div className="sm:col-span-3">
                  <label className="block mb-2 text-lg font-medium leading-6 text-gray-900">
                    標籤
                  </label>
                  <Select
                    id="tags"
                    name="tags"
                    isMulti
                    placeholder="選擇標籤"
                    options={options}
                    value={selectedTags}
                    onChange={handleTagChange}
                    styles={customStyles}
                  />
                </div>
              </div>
              {/* 封面照片 */}
              <div className="col-span-full">
                <label
                  htmlFor="cover-photo"
                  className="block text-lg font-medium leading-6 text-gray-900"
                >
                  封面照片
                </label>
                <p className=" text-sm leading-6 text-gray-600">橫式更好喔</p>
                <div className="mt-2 flex justify-center rounded-lg border border-dashed border-gray-900/25 px-6 py-10">
                  <div className="text-center">
                    {/* 顯示預覽 */}
                    {selectedPhotoFile ? (
                      <div>
                        <img
                          src={selectedPhotoFile}
                          alt="Preview"
                          className="ml-2 max-w-[683px] object-cover rounded-md"
                        />
                        {/* 移除照片的按鈕 */}
                        <button
                          type="button"
                          onClick={handleRemovePhotoFile}
                          className="mt-2 inline-flex rounded-md items-center px-2 py-1 text-xs font-medium text-red-600 hover:text-red-800 focus:outline-none focus:ring-2 focus:ring-red-500"
                        >
                          <MdDelete className="w-4 h-4 mr-1" />
                          移除照片
                        </button>
                      </div>
                    ) : (
                      <MdPhotoSizeSelectActual
                        className="mx-auto h-12 w-12 text-gray-300"
                        aria-hidden="true"
                      />
                    )}
                    <div className="mt-4 flex justify-center text-sm leading-6 text-gray-600">
                      <label
                        htmlFor="photo-upload"
                        className="relative cursor-pointer rounded-md bg-white font-semibold text-indigo-600 focus-within:outline-none focus-within:ring-2  "
                      >
                        <span>上傳檔案</span>
                        <input
                          id="photo-upload"
                          name="photo-upload"
                          type="file"
                          accept="image/*,.heic,.heif"
                          className="sr-only"
                          onChange={handlePhotoFileChange}
                        />
                      </label>
                      <p className="pl-1">嗚呼呼呼</p>
                    </div>
                    <p className="text-xs leading-5 text-gray-600">
                      PNG, JPG, GIF up to 10MB
                    </p>
                  </div>
                </div>
              </div>
              {/* gpx檔案上傳 */}
              <div className="col-span-full">
                <label
                  htmlFor="cover-photo"
                  className="block text-lg font-medium leading-6 text-gray-900"
                >
                  gpx檔案上傳
                </label>

                <div className="mt-2 flex justify-center rounded-lg border border-dashed border-gray-900/25 px-6 py-10">
                  <div className="text-center">
                    {/* 顯示預覽 */}
                    {selectedGpxFile ? (
                      <div>
                        {/* 移除照片的按鈕 */}
                        <p>{selectedGpxFile}</p>
                        <button
                          type="button"
                          onClick={handleRemoveGpxFile}
                          className="mt-2 inline-flex rounded-md items-center px-2 py-1 text-xs font-medium text-red-600 hover:text-red-800 focus:outline-none focus:ring-2 focus:ring-red-500"
                        >
                          <MdDelete className="w-4 h-4 mr-1" />
                          移除檔案
                        </button>
                      </div>
                    ) : (
                      <FaMapLocationDot
                        className="mx-auto h-12 w-12 text-gray-300"
                        aria-hidden="true"
                      />
                    )}
                    <div className="mt-4 flex justify-center text-sm leading-6 text-gray-600">
                      <label
                        htmlFor="gpxfile-upload"
                        className="relative cursor-pointer rounded-md bg-white font-semibold text-indigo-600 focus-within:outline-none focus-within:ring-2  "
                      >
                        <span>上傳檔案</span>
                        <input
                          id="gpxfile-upload"
                          name="gpxfile-upload"
                          type="file"
                          accept=".gpx"
                          className="sr-only"
                          onChange={handleGpxFileChange}
                        />
                      </label>
                      <p className="pl-1">嘿嘿嘿</p>
                    </div>
                    <p className="text-xs leading-5 text-gray-600">
                      選擇一個.gpx檔案
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="border-b border-gray-900/10 pb-12">
            <h2 className="text-base font-semibold leading-7 text-gray-900">
              文章內容
            </h2>
            <p className="mt-1 text-sm leading-6 text-gray-600">寫愈多愈好</p>
            {loadingArticle ? (
              <p className="mt-4 text-gray-500">載入文章內容中…</p>
            ) : (
              <MarkdownEdit
                onChange={handleMarkdownChange}
                initialData={initialContent}
              />
            )}
          </div>

          {/* 文章地圖：放在內文後面，才能選「綁在哪個標題底下」 */}
          <div className="border-b border-gray-900/10 pb-12">
            <h2 className="text-base font-semibold leading-7 text-gray-900">
              文章地圖
            </h2>
            <p className="mt-1 text-sm leading-6 text-gray-600">
              加入這篇文章去過的地點，讀者看文章時會有對應的互動地圖；不加地點就不會顯示地圖
            </p>
            {!loadingArticle && (
              <PlacesEditor
                places={places}
                onChange={setPlaces}
                contentHtml={markdownContent}
                gpx={gpxFile ?? existingGpx}
              />
            )}
          </div>
        </div>

        {/* 儲存按鈕固定在畫面底部：文章再長都不用捲到最下面才能存 */}
        <div
          className="sticky bottom-0 z-40 mt-6 flex flex-wrap items-center justify-end gap-x-3 gap-y-2 border-t border-gray-200 bg-white/95 px-1 pt-3 backdrop-blur"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          {formError && (
            <p className="mr-auto text-sm text-red-600">{formError}</p>
          )}
          <button
            type="button"
            onClick={() => router.push("/Dashboard/Dashboard?tab=文章管理")}
            className="rounded-xl opacity-30 text-red-900 px-3 py-1.5 text-sm font-semibold ring-1 ring-red-800  shadow-sm hover:ring-1  focus-visible:outline-red-600"
          >
            捨棄
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={(e) => handleSubmit(e, "draft")}
            className="rounded-xl w-20 text-gray-900 bg-white hover:bg-gray-100 border border-gray-200  px-3 py-1.5 text-sm font-semibold  shadow-sm  focus-visible:outline-gray-600 disabled:opacity-50"
          >
            草稿
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={(e) => handleSubmit(e, "published")}
            className=" rounded-xl w-20 bg-[#b04c1e] px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-amber-700  focus-visible:outline-amber-600 disabled:opacity-50"
          >
            {submitting ? "儲存中" : "發布"}
          </button>
        </div>
      </div>
    </form>
  );
}
