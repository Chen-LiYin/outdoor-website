import React from "react";
import Link from "next/link";
import { TagChip } from "../lib/tags";

export default function DiaryCard({ id, title, summary, date, image, tags = [] }) {
  return (
    <Link href={`/ArticleDetail/${id}`}>
      <div className="mx-2 mt-2 mb-4 max-w-md overflow-hidden rounded-lg bg-white shadow hover:bg-gray-50 hover:scale-105 hover:duration-300 transition cursor-pointer">
        <img src={image} className="aspect-video w-full object-cover" />
        <div className="p-4">
          <p className="mb-1 text-sm text-primary-500">
            <time>{date}</time>
          </p>
          <h3 className="text-xl font-medium text-gray-900 ">{title}</h3>
          <p className="mt-1 text-gray-500 line-clamp-3 leading-relaxed  ">
            {summary}
          </p>
          <div className="mt-4 flex gap-2 flex-wrap">
            {tags.map((tag) => (
              <TagChip key={tag} value={tag} />
            ))}
          </div>
        </div>
      </div>
    </Link>
  );
}
