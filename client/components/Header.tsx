import React from 'react';
import Image from 'next/image';
import Link from 'next/link';

// mobileHidden：手機版導覽列左邊已經有小 logo，大 logo 就不重複顯示
export default function Header({ mobileHidden = false }: { mobileHidden?: boolean }) {
  return (
    <div className={mobileHidden ? 'hidden md:block' : undefined}>
      <header className="justify-center p-2 flex items-center">
        <Link href={'/'}>
          <Image
            src={require('../public/logo.svg')}
            alt="logo"
            width={250}
          ></Image>
        </Link>
      </header>
    </div>
  );
}
