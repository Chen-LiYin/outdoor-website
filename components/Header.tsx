import React from "react";
import Image from "next/image";
import Link from "next/link";

export default function Header() {
  return (
    <div>
      <header className="justify-between p-2  flex items-center">
        <Link href={"/"}>
          {/* <Image
            src={require("../public/橫LOGO.svg")}
            alt="logo"
            width={250}
          ></Image> */}
        </Link>
      </header>
    </div>
  );
}
