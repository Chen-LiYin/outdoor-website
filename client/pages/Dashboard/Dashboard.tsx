import React from "react";
import Sidebar from "../../components/Dashboard/Sidebar";
import Content from "../../components/Dashboard/Content";
import { requireAdminPage } from "../../lib/requireAdmin";

// 沒登入的人會在伺服器端就被導去登入頁
export const getServerSideProps = requireAdminPage;

export default function Dashboard() {
  return (
    <div className="">
      <Sidebar />

      <Content />
    </div>
  );
}
