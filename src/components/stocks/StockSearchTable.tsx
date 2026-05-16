"use client";

import StockDrawer from "@/components/stocks/StockDrawer";
import type { StockDrawerBottomTab } from "@/components/stocks/StockDrawer";
import type { PageResult, Stock } from "@/lib/types";
import { getStocksPage } from "@/features/stocks/api";
import { Button, Space, Table, Tag, message } from "antd";
import type { TableColumnsType } from "antd";
import { useEffect, useMemo, useState } from "react";

type Query = {
  keyword: string;
  current: number;
  size: number;
};

export default function StockSearchTable({
  keyword,
}: {
  keyword: string;
}) {
  const [msg, contextHolder] = message.useMessage();

  const [query, setQuery] = useState<Query>({
    keyword,
    current: 1,
    size: 20,
  });
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState<PageResult<Stock>>({
    current: 1,
    size: 20,
    total: 0,
    records: [],
  });
  const [selected, setSelected] = useState<Stock | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerInitialBottomTab, setDrawerInitialBottomTab] =
    useState<StockDrawerBottomTab>("finance");

  const columns = useMemo<TableColumnsType<Stock>>(
    () => [
      {
        title: "代码",
        dataIndex: "code",
        width: 120,
        render: (v: string) => <Tag>{v}</Tag>,
      },
      { title: "名称", dataIndex: "name" },
      {
        title: "操作",
        key: "action",
        width: 120,
        render: (_, record) => (
          <Button
            type="link"
            onClick={() => {
              setSelected(record);
              setDrawerInitialBottomTab("finance");
              setDrawerOpen(true);
            }}
          >
            详情
          </Button>
        ),
      },
    ],
    []
  );

  useEffect(() => {
    setQuery((q) => ({ ...q, keyword, current: 1 }));
  }, [keyword]);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      setLoading(true);
      try {
        const data = await getStocksPage(query);
        if (!cancelled) setPage(data);
      } catch (e) {
        if (!cancelled) {
          msg.error(
            `股票列表加载失败：${e instanceof Error ? e.message : "unknown error"}`
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [msg, query.current, query.keyword, query.size]);

  return (
    <>
      {contextHolder}
      <Space orientation="vertical" size={12} style={{ width: "100%" }}>
        <Table<Stock>
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={page.records}
          pagination={{
            current: page.current,
            pageSize: page.size,
            total: page.total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条`,
            onChange: (current, size) =>
              setQuery((q) => ({ ...q, current, size: size ?? q.size })),
          }}
          onRow={(record) => ({
            onClick: () => {
              setSelected(record);
              setDrawerInitialBottomTab("finance");
              setDrawerOpen(true);
            },
          })}
        />
      </Space>

      <StockDrawer
        open={drawerOpen}
        stock={selected}
        initialBottomTab={drawerInitialBottomTab}
        onClose={() => setDrawerOpen(false)}
      />
    </>
  );
}

