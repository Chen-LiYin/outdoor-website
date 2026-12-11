import type { GetServerSideProps } from "next";
import { checkSession } from "./api";
import { TOKEN_COOKIE } from "./authToken";

// 後台頁面用：在伺服器端先確認登入，沒登入直接導到登入頁，後台畫面完全不會送出去
export const requireAdminPage: GetServerSideProps = async ({ req, resolvedUrl }) => {
  const token = req.cookies[TOKEN_COOKIE];
  if (token && (await checkSession(token))) return { props: {} };
  return {
    redirect: {
      destination: `/Login/Login?next=${encodeURIComponent(resolvedUrl)}`,
      permanent: false,
    },
  };
};
