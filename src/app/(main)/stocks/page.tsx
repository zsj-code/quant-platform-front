"use client";

import StockSearchTable from "@/components/stocks/StockSearchTable";
import { Space, Typography } from "antd";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";

export default function StocksPage() {
  const searchParams = useSearchParams();
  const keyword = useMemo(
    () => (searchParams.get("keyword") ?? "").trim(),
    [searchParams]
  );

  return (
    <Space orientation="vertical" size={12} style={{ width: "100%" }}>
      <Typography.Title level={3} style={{ margin: 0 }}>
        股票
      </Typography.Title>

      <StockSearchTable keyword={keyword} />
    </Space>
  );
}

