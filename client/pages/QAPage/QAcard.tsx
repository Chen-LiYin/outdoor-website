import React from "react";

export default function QAcard({ title, content }) {
  return (
    <div className="space-y-12 px-2 xl:px-16 mt-6">
      <div className="mt-4 flex">
        <div>
          <div className="flex items-center h-16 border-l-4 border-[#885f58]">
            <span className="text-3xl text-[#885f58] px-4">Q.</span>
          </div>
          <div className="flex items-center h-16 border-l-4 border-gray-400">
            <span className="text-3xl text-gray-400 px-4">A.</span>
          </div>
        </div>

        <div>
          <div className="flex items-center h-16">
            <span className="text-xl text-[#885f58] font-bold">{`${title}`}</span>
          </div>
          <div className="flex items-center py-2">
            <span className="text-gray-500">{`${content}`}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
