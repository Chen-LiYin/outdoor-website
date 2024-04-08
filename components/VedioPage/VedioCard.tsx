import React from "react";
import { useMobile } from "../../src/MobileContext";

export default function YoutubeEmbed({ url, title }) {
  const { isMobileView } = useMobile();
  return (
    <div className="m-2">
      <div className=" px-2 py-1  justify-center flex-col items-center rounded-md">
        <div className="justify-center m-1 items-center">
          <p className="text-center text-lg m-2">{`${title}`}</p>
          <div className="border-b border-gray-900/20"></div>
        </div>

        <iframe
          width="560"
          height="315"
          className={` ${isMobileView ? " w-[340px] h-[205px]" : ""} shadow-lg m-2 sm:h-[205px]  w-[400px] mx-auto rounded-lg`}
          src={`${url}`}
          title="YouTube video player"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        ></iframe>
      </div>
      <div className="   pt-4 flex-col  mt-6"></div>{" "}
    </div>
  );
}
