import React, { useState } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { login } from '../../lib/api';
import { setToken, safeNextPath } from '../../lib/authToken';

export default function Login() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { token, maxAge } = await login(username.trim(), password);
      setToken(token, maxAge);
      // 從哪個後台頁面被導過來的，登入後就回到那一頁
      router.replace(safeNextPath(router.query.next));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div>
      <Head>
        <title key="title">登入｜Jerry's Diary</title>
        <meta key="robots" name="robots" content="noindex, nofollow" />
      </Head>
      <section className="min-h-[650px] flex items-center justify-center px-4">
        <div className="bg-gray-100 flex rounded-xl shadow-lg max-w-3xl">
          <div className="w-80 p-6">
            <h1 className="text-xl font-bold text-black">Jerry's Diary</h1>
            <p className="my-4 text-sm text-gray-700">後台登入</p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <input
                className="p-2 mt-6 rounded-xl border"
                type="text"
                name="username"
                autoComplete="username"
                placeholder="帳號"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
              <div className="relative">
                <input
                  className="p-2 rounded-xl border w-full pr-10"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  placeholder="密碼"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? '隱藏密碼' : '顯示密碼'}
                  className="absolute top-1/2 -translate-y-1/2 right-3 text-xs text-gray-500"
                >
                  {showPassword ? '隱藏' : '顯示'}
                </button>
              </div>

              {error && <p className="text-sm text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={busy}
                className="bg-[#002D74] rounded-xl text-white py-2 disabled:opacity-50"
              >
                {busy ? '登入中…' : '登入'}
              </button>
            </form>
          </div>

          <div className="sm:block hidden w-1/2 relative">
            <Image
              className="rounded-xl object-cover w-full h-full"
              src={require('../../public/photo/007.jpg')}
              alt=""
              width={300}
              height={600}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
