import React, { useState } from "react";
import MarkdownEdit from "../../components/ArticleForm/MarkdownEdit";
import DatePicker from "react-datepicker";
import { MdPhotoSizeSelectActual, MdDelete } from "react-icons/md";
import "react-datepicker/dist/react-datepicker.css";
import { FaCalendarAlt } from "react-icons/fa";
import Select, { StylesConfig } from "react-select";
import chroma from "chroma-js";
import { ColourOption, colourOptions } from "../../data/color";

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

export default function ArticleForm() {
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [selectedTags, setSelectedTags] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);

  //即時預覽照片
  const handleFileChange = (event) => {
    const file = event.target.files[0];

    if (file) {
      // 使用 URL.createObjectURL 創建文件的 URL
      const fileUrl = URL.createObjectURL(file);
      setSelectedFile(fileUrl);
    }
  };
  const handleRemoveFile = () => {
    setSelectedFile(null);
  };

  //tag options
  const options = [
    { value: "intermediate", label: "中級山", color: "#ad864c" },
    { value: "high", label: "高山", color: "#ad864c" },
    { value: "knowledge", label: "知識", color: "#ad864c" },
    { value: "outdoor", label: "戶外專題", color: "#ad864c" },
    { value: "greek", label: "溯溪", color: "#ad864c" },
    { value: "climb", label: "攀岩", color: "#ad864c" },
    // Add more options as needed
  ];

  const handleChange = (selectedOptions) => {
    setSelectedTags(selectedOptions);
  };

  return (
    <form className="mx-6 flex flex-col justify-center items-center ">
      <div className="mt-6 mx-auto">
        <div className="space-y-12">
          <div className="border-b border-gray-900/10 pb-12">
            <h2 className="text-2xl font-semibold leading-7 text-gray-900">
              新增文章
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
                      className="block px-3 py-2 flex-1  bg-transparent  text-gray-900   sm:text-sm sm:leading-6"
                      placeholder=""
                    />
                  </div>
                </div>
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
                    className="block p-3 w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset  sm:text-sm sm:leading-6"
                    defaultValue={""}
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
                    onChange={handleChange}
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
                    {selectedFile ? (
                      <div>
                        <img
                          src={selectedFile}
                          alt="Preview"
                          className="ml-2 max-w-[683px] object-cover rounded-md"
                        />
                        {/* 移除照片的按鈕 */}
                        <button
                          type="button"
                          onClick={handleRemoveFile}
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
                        htmlFor="file-upload"
                        className="relative cursor-pointer rounded-md bg-white font-semibold text-indigo-600 focus-within:outline-none focus-within:ring-2  "
                      >
                        <span>上傳檔案</span>
                        <input
                          id="file-upload"
                          name="file-upload"
                          type="file"
                          className="sr-only"
                          onChange={handleFileChange}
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
            </div>
          </div>

          <div className="border-b border-gray-900/10 pb-12">
            <h2 className="text-base font-semibold leading-7 text-gray-900">
              文章內容
            </h2>
            <p className="mt-1 text-sm leading-6 text-gray-600">寫愈多愈好</p>
            <MarkdownEdit />

            <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-6">
              <div className="sm:col-span-3">
                <label
                  htmlFor="first-name"
                  className="block text-sm font-medium leading-6 text-gray-900"
                >
                  First name
                </label>
                <div className="mt-2">
                  <input
                    type="text"
                    name="first-name"
                    id="first-name"
                    autoComplete="given-name"
                    className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset  sm:text-sm sm:leading-6"
                  />
                </div>
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="last-name"
                  className="block text-sm font-medium leading-6 text-gray-900"
                >
                  Last name
                </label>
                <div className="mt-2">
                  <input
                    type="text"
                    name="last-name"
                    id="last-name"
                    autoComplete="family-name"
                    className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset  sm:text-sm sm:leading-6"
                  />
                </div>
              </div>

              <div className="sm:col-span-4">
                <label
                  htmlFor="email"
                  className="block text-sm font-medium leading-6 text-gray-900"
                >
                  Email address
                </label>
                <div className="mt-2">
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset  sm:text-sm sm:leading-6"
                  />
                </div>
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="country"
                  className="block text-sm font-medium leading-6 text-gray-900"
                >
                  Country
                </label>
                <div className="mt-2">
                  <select
                    id="country"
                    name="country"
                    autoComplete="country-name"
                    className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset sm:max-w-xs sm:text-sm sm:leading-6"
                  >
                    <option>United States</option>
                    <option>Canada</option>
                    <option>Mexico</option>
                  </select>
                </div>
              </div>

              <div className="col-span-full">
                <label
                  htmlFor="street-address"
                  className="block text-sm font-medium leading-6 text-gray-900"
                >
                  Street address
                </label>
                <div className="mt-2">
                  <input
                    type="text"
                    name="street-address"
                    id="street-address"
                    autoComplete="street-address"
                    className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset  sm:text-sm sm:leading-6"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 sm:col-start-1">
                <label
                  htmlFor="city"
                  className="block text-sm font-medium leading-6 text-gray-900"
                >
                  City
                </label>
                <div className="mt-2">
                  <input
                    type="text"
                    name="city"
                    id="city"
                    autoComplete="address-level2"
                    className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="region"
                  className="block text-sm font-medium leading-6 text-gray-900"
                >
                  State / Province
                </label>
                <div className="mt-2">
                  <input
                    type="text"
                    name="region"
                    id="region"
                    autoComplete="address-level1"
                    className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="postal-code"
                  className="block text-sm font-medium leading-6 text-gray-900"
                >
                  ZIP / Postal code
                </label>
                <div className="mt-2">
                  <input
                    type="text"
                    name="postal-code"
                    id="postal-code"
                    autoComplete="postal-code"
                    className="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm sm:leading-6"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="border-b border-gray-900/10 pb-12">
            <h2 className="text-base font-semibold leading-7 text-gray-900">
              Notifications
            </h2>
            <p className="mt-1 text-sm leading-6 text-gray-600">
              We'll always let you know about important changes, but you pick
              what else you want to hear about.
            </p>

            <div className="mt-10 space-y-10">
              <fieldset>
                <legend className="text-sm font-semibold leading-6 text-gray-900">
                  By Email
                </legend>
                <div className="mt-6 space-y-6">
                  <div className="relative flex gap-x-3">
                    <div className="flex h-6 items-center">
                      <input
                        id="comments"
                        name="comments"
                        type="checkbox"
                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                      />
                    </div>
                    <div className="text-sm leading-6">
                      <label
                        htmlFor="comments"
                        className="font-medium text-gray-900"
                      >
                        Comments
                      </label>
                      <p className="text-gray-500">
                        Get notified when someones posts a comment on a posting.
                      </p>
                    </div>
                  </div>
                  <div className="relative flex gap-x-3">
                    <div className="flex h-6 items-center">
                      <input
                        id="candidates"
                        name="candidates"
                        type="checkbox"
                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                      />
                    </div>
                    <div className="text-sm leading-6">
                      <label
                        htmlFor="candidates"
                        className="font-medium text-gray-900"
                      >
                        Candidates
                      </label>
                      <p className="text-gray-500">
                        Get notified when a candidate applies for a job.
                      </p>
                    </div>
                  </div>
                  <div className="relative flex gap-x-3">
                    <div className="flex h-6 items-center">
                      <input
                        id="offers"
                        name="offers"
                        type="checkbox"
                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                      />
                    </div>
                    <div className="text-sm leading-6">
                      <label
                        htmlFor="offers"
                        className="font-medium text-gray-900"
                      >
                        Offers
                      </label>
                      <p className="text-gray-500">
                        Get notified when a candidate accepts or rejects an
                        offer.
                      </p>
                    </div>
                  </div>
                </div>
              </fieldset>
              <fieldset>
                <legend className="text-sm font-semibold leading-6 text-gray-900">
                  Push Notifications
                </legend>
                <p className="mt-1 text-sm leading-6 text-gray-600">
                  These are delivered via SMS to your mobile phone.
                </p>
                <div className="mt-6 space-y-6">
                  <div className="flex items-center gap-x-3">
                    <input
                      id="push-everything"
                      name="push-notifications"
                      type="radio"
                      className="h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-600"
                    />
                    <label
                      htmlFor="push-everything"
                      className="block text-sm font-medium leading-6 text-gray-900"
                    >
                      Everything
                    </label>
                  </div>
                  <div className="flex items-center gap-x-3">
                    <input
                      id="push-email"
                      name="push-notifications"
                      type="radio"
                      className="h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-600"
                    />
                    <label
                      htmlFor="push-email"
                      className="block text-sm font-medium leading-6 text-gray-900"
                    >
                      Same as email
                    </label>
                  </div>
                  <div className="flex items-center gap-x-3">
                    <input
                      id="push-nothing"
                      name="push-notifications"
                      type="radio"
                      className="h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-600"
                    />
                    <label
                      htmlFor="push-nothing"
                      className="block text-sm font-medium leading-6 text-gray-900"
                    >
                      No push notifications
                    </label>
                  </div>
                </div>
              </fieldset>
            </div>
          </div>
        </div>

        <div className="my-6 flex items-center justify-end gap-x-3">
          <button
            type="button"
            className="rounded-xl opacity-30 text-red-900 px-3 py-1.5 text-sm font-semibold ring-1 ring-red-800  shadow-sm hover:ring-1  focus-visible:outline-red-600"
          >
            捨棄
          </button>
          <button
            type="button"
            className="rounded-xl w-20 text-gray-900 bg-white hover:bg-gray-100 border border-gray-200  px-3 py-1.5 text-sm font-semibold  shadow-sm  focus-visible:outline-gray-600"
          >
            草稿
          </button>

          <button
            type="submit"
            className=" rounded-xl w-20 bg-[#b04c1e] px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-amber-700  focus-visible:outline-amber-600"
          >
            發布
          </button>
        </div>
      </div>
    </form>
  );
}
