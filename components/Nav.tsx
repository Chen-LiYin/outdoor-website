import React from "react";
import Link from "next/link";

export default function Nav (){
    return (
        <div>
            <nav className="bg-gray-100 mx-2 my-1 rounded-sm">
        <ul className="flex  justify-center font font-noto-serif font-bold ">
          
          <li className="mx-2 hover:text-[#885f58]  ">
            <Link href="/">比對系統</Link>
          </li>
          <li className="mx-2 hover:text-[#885f58] ">
            <Link href="/CheckList/CheckList">檢查表系統</Link>
          </li>
          <li className="mx-2 hover:text-[#885f58] ">
            查詢系統
          </li>
        </ul>
      </nav>
        </div>
    );
}