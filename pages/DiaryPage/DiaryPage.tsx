import DiaryCard from "../../components/DiaryCard";
import React from "react";
import Image from "next/image";

const DiaryData = [
  {
    title: "高領古道",
    // (限300字)
    date: "2021/10/10",
    summary:
      "北坑溪古道修築於日治大正十二年（1923），完工於大正十四年（1925），全長約74 公里，為日治時期所修築的理蕃道路之一，此道路位於今日新竹五峰鄉與苗栗縣泰安鄉的後山地帶，最大特點是呈現「南北向」的道路系統，在日治時期的山區交通史上扮演著相當重要角色。 從日治大正六年（1917）起，發生霞喀羅事件，造成修築隘勇線，也加速「霞喀羅道路」與「北坑溪道路」的修築，以鎮壓與管理霞喀羅群，但道路沒有直接通過部落。 古道在 2004 年前後，曾由雪霸國家公園整修觀霧到二本松路段，隨即遇到颱風，而荒廢至今。觀霧到檜山駐在所路段，部分變成大鹿林道，從檜山駐在所到田村臺駐在所路段，則屬於崩塌，不利於行",
    image: "/photo/001.jpg",
    span: "中級山",
  },
  {
    title: "Article 2 Title",
    date: "2021/09/10",
    summary: "Summary of Article 2.",
    image: "/photo/002.jpg",
    span: "高山",
  },
  {
    title: "高領古道",
    // (限300字)
    date: "2021/10/10",
    summary:
      "北坑溪古道修築於日治大正十二年（1923），完工於大正十四年（1925），全長約74 公里，為日治時期所修築的理蕃道路之一，此道路位於今日新竹五峰鄉與苗栗縣泰安鄉的後山地帶，最大特點是呈現「南北向」的道路系統，在日治時期的山區交通史上扮演著相當重要角色。 從日治大正六年（1917）起，發生霞喀羅事件，造成修築隘勇線，也加速「霞喀羅道路」與「北坑溪道路」的修築，以鎮壓與管理霞喀羅群，但道路沒有直接通過部落。 古道在 2004 年前後，曾由雪霸國家公園整修觀霧到二本松路段，隨即遇到颱風，而荒廢至今。觀霧到檜山駐在所路段，部分變成大鹿林道，從檜山駐在所到田村臺駐在所路段，則屬於崩塌，不利於行",
    image: "/photo/001.jpg",
    span: "中級山",
  },
  {
    title: "Article 2 Title",
    date: "2021/09/10",
    summary: "Summary of Article 2.",
    image: "/photo/002.jpg",
    span: "高山",
  },
];

export default function DiaryPage() {
  return (
    <div className="mx-20">
      <div className="justify-center mt-4 mb-3 items-center">
        <p className="text-center text-xl m-2 border-b p-2 border-gray-900/10">
          日常隨筆
        </p>
      </div>
      <div className="grid md:grid-cols-3 gap-2 grid-cols-1">
        {DiaryData.map((article, index) => (
          <DiaryCard
            key={index}
            title={article.title}
            summary={article.summary}
            image={article.image}
            span={article.span}
            date={article.date}
          />
        ))}
      </div>
    </div>
  );
}
