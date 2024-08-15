import React from "react";
import Sidebar from "../../components/Dashboard/Sidebar";
import Table from "../../components/Dashboard/ArticleTable";
import Content from "../../components/Dashboard/Content";

export default function Dashboard() {
  return (
    <div className="">
      <Sidebar />

      <Content />
    </div>
  );
}
