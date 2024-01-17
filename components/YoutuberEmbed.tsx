import React from "react";
import { useMobile } from "../src/MobileContext";

export default function YoutubeEmbed({ url }) {
  const { isMobileView } = useMobile();
  return (
    <div className="video-responsive rounded-md">
      <iframe
        width="560"
        height="315"
        className={`${isMobileView ? " w-[350px] h-[205px]" : ""} shadow-lg  lg:w-[960px] lg:h-[560px] md:w-[800px] md:h-[470px] justify-center items-center mx-auto rounded-lg`}
        src={`${url}`}
        title="YouTube video player"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      ></iframe>
    </div>
  );
}
