import React from "react";
import VedioCard from "../../components/VedioPage/VedioCard";

export default function VedioPage() {
  return (
    <div className="flex items-center justify-center">
      <div className=" flex-col">
        <div className="justify-center mt-4 mb-3 items-center">
          <p className="text-center text-xl m-2 border-b p-2 border-gray-900/10">
            山行頻道
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-2 grid-cols-1">
          <VedioCard
            url={
              "https://www.youtube.com/embed/GTBu66TTJ7Y?si=TzB3FJo8DxaOObJx&amp;start=1"
            }
            title={"石山秀湖上卑南主"}
          />
          <VedioCard
            url={
              "https://www.youtube.com/embed/tVDaUf_eqdc?si=6rnIw5pix0uf1XCz"
            }
            title={"饅頭山"}
          />

          <VedioCard
            url={
              "https://www.youtube.com/embed/OPZFHNYuzS4?si=oySZIBqnKE3Tynlx"
            }
            title={"白雞三山"}
          />
          <VedioCard
            url={
              "https://www.youtube.com/embed/GTBu66TTJ7Y?si=TzB3FJo8DxaOObJx&amp;start=1"
            }
            title={"石山秀湖上卑南主"}
          />
        </div>
      </div>
    </div>
  );
}
