import React from "react";
import Link from "next/link";
import { TagChip } from "../lib/tags";
import { articlePath } from "../lib/seo";

// 文章卡片：手機一排兩張（參考 outsiders 的列表），手機上只顯示第一個標籤、摘要也比較短
export default function DiaryCard({ id, slug = undefined, title, summary, date, image, tags = [] }) {
  return (
    <Link href={articlePath({ _id: id, slug })} className="group block h-full">
      <article className="h-full flex flex-col overflow-hidden rounded-lg bg-white md:shadow md:hover:shadow-lg transition-shadow">
        <div className="overflow-hidden rounded-md md:rounded-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt={title}
            loading="lazy"
            className="aspect-[4/3] md:aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>
        <div className="flex flex-col flex-1 pt-3 md:p-4 text-center md:text-left">
          {tags.length > 0 && (
            <div className="flex gap-1.5 flex-wrap justify-center md:justify-start mb-2">
              {tags.map((tag, index) => (
                // 手機只顯示第一個標籤，避免兩欄的窄卡片被標籤塞滿
                <span key={tag} className={index > 0 ? "hidden md:inline-flex" : "inline-flex"}>
                  <TagChip value={tag} />
                </span>
              ))}
            </div>
          )}
          <h3 className="text-[15px] leading-snug md:text-xl md:leading-normal font-semibold text-gray-900 line-clamp-2 group-hover:text-[#885f58] transition-colors">
            {title}
          </h3>
          {/* 摘要：手機卡片比較窄，用小一點的字、最多 2 行；平板以上最多 3 行，多的字變成… */}
          <p className="mt-1.5 md:mt-2 text-[13px] md:text-base text-gray-500 leading-relaxed line-clamp-2 md:line-clamp-3">
            {summary}
          </p>
          <time className="mt-2 md:mt-auto md:pt-3 text-xs md:text-sm text-gray-400">{date}</time>
        </div>
      </article>
    </Link>
  );
}
