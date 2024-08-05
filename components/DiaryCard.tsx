import React from "react";

export default function DiaryCard({ title, summary, date, image, span }) {
  return (
    <div>
      <div className="mx-2 mt-2 mb-4 max-w-md overflow-hidden rounded-lg bg-white shadow hover:bg-gray-50 hover:scale-105 hover:duration-300 transition cursor-default">
        <img src={image} className="aspect-video w-full object-cover" />
        <div className="p-4">
          <p className="mb-1 text-sm text-primary-500">
            <time>{date}</time>
          </p>
          <h3 className="text-xl font-medium text-gray-900 ">{title}</h3>
          <p className="mt-1 text-gray-500 line-clamp-3 leading-relaxed  ">
            {summary}
          </p>
          <div className="mt-4 flex gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#fff6e8] px-2 py-1 text-xs font-semibold text-[#ad864c]">
              {span}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
