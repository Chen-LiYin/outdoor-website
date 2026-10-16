import { useRouter } from "next/router";
import React from "react";
import ArticleTable from "./ArticleTable";
import PhotoTable from "./PhotoTable";
import VedioTable from "./VedioTable";
import QATable from "./QATable";
import TagTable from "./TagTable";

export default function Content() {
  const router = useRouter();
  const { tab } = router.query;

  const renderComponent = () => {
    switch (tab) {
      case "文章管理":
        return <ArticleTable />;
      case "相簿管理":
        return <PhotoTable />;
      case "頻道管理":
        return <VedioTable />;
      case "問答管理":
        return <QATable />;
      case "標籤管理":
        return <TagTable />;
      default:
        return;
    }
  };

  return <div className="w-full px-10">{renderComponent()}</div>;
}
