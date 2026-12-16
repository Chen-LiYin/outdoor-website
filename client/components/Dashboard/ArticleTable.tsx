import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { getArticles, deleteArticle, Article } from '../../lib/api';
import { useTags } from '../../lib/tags';
import Image from 'next/image';
import { articlePath } from '../../lib/seo';
import { FaEdit, FaTrashAlt } from 'react-icons/fa';

export default function ArticleTable() {
  const router = useRouter();
  const { tagLabel } = useTags();
  const [isActionsDropdownOpen, setIsActionsDropdownOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [TableData, setTableData] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const totalItems = TableData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / 10));

  const loadArticles = () => {
    setLoading(true);
    getArticles()
      .then(setTableData)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadArticles();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('確定要刪除這篇文章嗎？')) return;
    await deleteArticle(id);
    loadArticles();
  };

  const toggleActionsDropdown = () => {
    setIsActionsDropdownOpen(!isActionsDropdownOpen);
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  return (
    <div className=" w-full pl-[12rem] ">
      <section className="sm:p-5 antialiased">
        <div>
          <p className="px-4 text-xl">文章管理</p>
          <div className="bg-white   relative shadow-md sm:rounded-lg overflow-hidden">
            <div className="flex flex-col md:flex-row items-center justify-between space-y-3 md:space-y-0 md:space-x-4 p-4">
              {/* searchbar */}
              <div className="w-full md:w-1/2">
                <form className="flex items-center">
                  <label className="sr-only">Search</label>
                  <div className="relative w-full">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                      <svg
                        aria-hidden="true"
                        className="w-5 h-5 text-gray-500 "
                        fill="currentColor"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          fill-rule="evenodd"
                          d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                          clip-rule="evenodd"
                        />
                      </svg>
                    </div>
                    <input
                      type="text"
                      id="simple-search"
                      className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full pl-10 p-2  "
                      placeholder="Search"
                    />
                  </div>
                </form>
              </div>

              <div className="w-full md:w-auto flex flex-col md:flex-row space-y-2 md:space-y-0 items-stretch md:items-center justify-end md:space-x-3 flex-shrink-0">
                <a
                  type="button"
                  id="createProductModalButton"
                  href="/ArticleForm/ArticleForm"
                  className="flex items-center justify-center text-black bg-[#f6c68a] hover:bg-[#f9be77] focus:ring-2 focus:ring-[#794200] font-medium rounded-lg text-sm px-4 py-2  focus:outline-none "
                >
                  <svg
                    className="h-3.5 w-3.5 mr-2"
                    fill="currentColor"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path
                      clip-rule="evenodd"
                      fill-rule="evenodd"
                      d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"
                    />
                  </svg>
                  新增文章
                </a>

                <div className="flex items-center space-x-3 w-full md:w-auto">
                  {/* action button */}
                  <button
                    id="actionsDropdownButton"
                    onClick={toggleActionsDropdown}
                    className="w-full md:w-auto flex items-center justify-center py-2 px-4 text-sm font-medium text-gray-900  bg-white rounded-lg border border-gray-200 hover:bg-gray-100 hover:text-primary-700 focus:z-10 focus:ring-2 focus:ring-gray-200    "
                    type="button"
                  >
                    <svg
                      className="-ml-1 mr-1.5 w-5 h-5"
                      fill="currentColor"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <path
                        clip-rule="evenodd"
                        fill-rule="evenodd"
                        d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                      />
                    </svg>
                    功能
                  </button>

                  {isActionsDropdownOpen && (
                    <div
                      id="actionsDropdown"
                      className="absolute z-10 w-40 mt-24   bg-white rounded divide-y divide-gray-100 shadow"
                    >
                      <div className="py-1">
                        <a
                          href="#"
                          className="block py-2 px-4 text-sm text-red-700 hover:bg-red-100"
                        >
                          刪除全部
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-center text-gray-500 ">
                <thead className=" text-base  text-gray-700 bg-gray-50  ">
                  <tr>
                    <th scope="col" className="px-2 py-4">
                      標題
                    </th>
                    <th scope="col" className="px-1 py-3">
                      開始時間
                    </th>
                    <th scope="col" className="px-1 py-3">
                      結束時間
                    </th>
                    <th scope="col" className="px-2 py-3">
                      簡介
                    </th>
                    <th scope="col" className="px-2 py-3">
                      標籤
                    </th>
                    <th scope="col" className="px-2 py-3">
                      狀態
                    </th>
                    <th scope="col" className="px-2 py-3">
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {/* <tbody> 裡只能放 <tr>，圖片直接放進來的話，伺服器輸出的 HTML 會被瀏覽器搬到表格外面，
                      跟 React 預期的結構對不上，就會出現 Hydration failed 錯誤 */}
                  {loading && (
                    <tr>
                      <td colSpan={7} className="py-6">
                        <Image
                          src={require('../../public/loading.gif')}
                          alt="loading"
                          width={250}
                          className="mx-auto"
                        />
                      </td>
                    </tr>
                  )}
                  {!loading && TableData.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-2 py-6 text-gray-500">
                        還沒有文章
                      </td>
                    </tr>
                  )}
                  {TableData.map((article) => (
                    <tr
                      key={article._id}
                      onClick={() =>
                        router.push(articlePath(article))
                      }
                      className="border-b hover:bg-slate-50 cursor-pointer"
                    >
                      <th
                        scope="row"
                        // 標題太長就用「…」截斷，滑鼠移上去可以看到完整標題
                        title={article.title}
                        className="px-2 py-3 font-medium text-gray-900 max-w-[16rem] truncate"
                      >
                        {article.title}
                      </th>
                      <td className="px-1 py-3">
                        {new Date(article.start_date).toLocaleDateString(
                          'zh-TW',
                        )}
                      </td>
                      <td className="px-1 py-3">
                        {new Date(article.end_date).toLocaleDateString('zh-TW')}
                      </td>
                      <td title={article.summary} className="px-2 py-3 max-w-[12rem] truncate">
                        {article.summary}
                      </td>
                      <td className="px-2 py-3">
                        {article.tags.map((t) => tagLabel(t)).join('、')}
                      </td>
                      <td className="px-2 py-3 whitespace-nowrap">
                        {article.status === 'draft' ? '草稿' : '已發布'}
                      </td>
                      {/* 跟其他管理表格（問與答）一樣用圖示；滑鼠移上去會顯示「編輯」「刪除」 */}
                      <td
                        className="px-2 py-3 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-center gap-3">
                          <a
                            href={`/ArticleForm/ArticleForm?id=${article._id}`}
                            aria-label={`編輯「${article.title}」`}
                            title="編輯"
                            className="p-1 text-gray-500 hover:text-blue-800"
                          >
                            <FaEdit className="w-4 h-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDelete(article._id)}
                            aria-label={`刪除「${article.title}」`}
                            title="刪除"
                            className="p-1 text-gray-500 hover:text-red-800"
                          >
                            <FaTrashAlt className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* footer */}
            <footer
              className="sticky  bottom-0 left-0 w-full flex  justify-between items-start md:items-center space-y-3 md:space-y-0 p-4 bg-white"
              aria-label="Table navigation"
            >
              <span className="text-sm font-normal text-gray-500 ">
                Total{' '}
                <span className="font-semibold text-gray-900 ">
                  {totalItems}
                </span>
              </span>
              <ul className="inline-flex items-stretch -space-x-px">
                <li>
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="flex items-center justify-center h-full py-1.5 px-3 ml-0 text-gray-500 bg-white rounded-l-lg border border-gray-300 hover:bg-gray-100 hover:text-gray-700"
                  >
                    <span className="sr-only">Previous</span>
                    <svg
                      className="w-5 h-5"
                      aria-hidden="true"
                      fill="currentColor"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        fillRule="evenodd"
                        d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </li>
                {[...Array(totalPages)].map((_, index) => (
                  <li key={index}>
                    <button
                      onClick={() => handlePageChange(index + 1)}
                      className={`flex items-center justify-center text-sm py-2 px-3 leading-tight ${
                        currentPage === index + 1
                          ? 'text-gray-600 bg-gray-50 border border-gray-300 hover:bg-gray-100 hover:text-gray-700'
                          : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-100 hover:text-gray-700'
                      }`}
                    >
                      {index + 1}
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="flex items-center justify-center h-full py-1.5 px-3 leading-tight text-gray-500 bg-white rounded-r-lg border border-gray-300 hover:bg-gray-100 hover:text-gray-700"
                  >
                    <span className="sr-only">Next</span>
                    <svg
                      className="w-5 h-5"
                      aria-hidden="true"
                      fill="currentColor"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        fillRule="evenodd"
                        d="M7.293 14.707a1 1 0 010-1.414L10.586 10l-3.293-3.293a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </li>
              </ul>
            </footer>
          </div>
        </div>
      </section>
    </div>
  );
}
