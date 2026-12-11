import { useRouter } from "next/router";
import React from "react";
import ArticleTable from "./ArticleTable";
import VedioTable from "./VedioTable";
import QATable from "./QATable";
import TagTable from "./TagTable";
import ReelTable from "./ReelTable";
import PinTable from "./PinTable";

export default function Content() {
  const router = useRouter();
  const { tab } = router.query;

  const renderComponent = () => {
    switch (tab) {
      case "文章管理":
        return <ArticleTable />;
      case "頻道管理":
        return <VedioTable />;
      case "問答管理":
        return <QATable />;
      case "首頁釘選":
        return <PinTable />;
      case "標籤管理":
        return <TagTable />;
      case "IG影片管理":
        return <ReelTable />;
      default:
        return;
    }
  };

  return <div className="w-full px-10">{renderComponent()}</div>;
}
