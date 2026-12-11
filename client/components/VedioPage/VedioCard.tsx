import React from "react";
import { youtubeEmbedUrl } from "../../lib/api";

// 一支 YouTube 影片：標題＋16:9 的播放器，寬度跟著格子自動縮放（手機、電腦都不會跑版）
export default function VedioCard({ videoId, title }: { videoId: string; title: string }) {
  return (
    <article className="flex flex-col">
      <h2 className="text-center text-lg mb-2">{title}</h2>
      <div className="border-b border-gray-900/20 mb-3" />
      <div className="relative w-full aspect-video overflow-hidden rounded-lg shadow-lg bg-black">
        <iframe
          className="absolute inset-0 w-full h-full border-0"
          src={youtubeEmbedUrl(videoId)}
          title={title}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    </article>
  );
}
