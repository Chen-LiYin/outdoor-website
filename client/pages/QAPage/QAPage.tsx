import React from "react";
import Head from "next/head";
import QAcard from "../QAPage/QAcard";

const QAData = [
  {
    title: "山上溫差大，該如何穿衣？",
    content:
      "山上溫差很大，建議洋蔥式穿法： 底層-吸濕排汗層，中層-保暖層，外層-防風防水層， 在多變的高山氣象和高強度的行走下，利用洋蔥式穿法來調節體溫，在山上最重要的就是不能讓自己失溫，因此要隨時注意保暖。",
  },
  {
    title: "山上的路況如何？",
    content:
      "通常因為山路濕滑且崎嶇不平，故我們需要使用鞋底紋路較深且防水的登山鞋，沒有登山鞋也可以穿雨鞋，雨鞋建議要加買鞋墊，再搭配厚長襪一起穿著。",
  },
];

export default function QAPage() {
  return (
    <div className="p-8">
      {/* 暫時從導覽列隱藏：先不給搜尋引擎收錄（要恢復時連同 Nav.tsx 的 hidden、sitemap 一起改回來） */}
      <Head>
        <meta key="robots" name="robots" content="noindex, follow" />
      </Head>
      <div className="bg-white p-4 rounded-lg shadow-xl xl:mx-14 ">
        <div className="justify-center mt-4 mb-3 items-center">
          <p className="text-center text-xl m-2 border-b p-2 border-gray-900/10">
            常見問題
          </p>
        </div>
        {QAData.map((QA, index) => (
          <QAcard key={index} title={QA.title} content={QA.content} />
        ))}
      </div>
    </div>
  );
}
