"use client";

import {
  SettingOutlined,
  AppstoreOutlined,
  BarChartOutlined,
  FundOutlined,
  MoonOutlined,
  SearchOutlined,
  StockOutlined,
  SunOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import { Input, Layout, Menu, Select, Space, Switch, Typography } from "antd";
import type { MenuProps } from "antd";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useAppRole, useAppTheme } from "@/app/providers";

export default function AppShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { Header, Content, Sider } = Layout;
  const HEADER_HEIGHT = 64;
  const { theme, toggleTheme } = useAppTheme();
  const { role, setRole } = useAppRole();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [keywordDraft, setKeywordDraft] = useState("");

  useEffect(() => {
    // 同步地址栏 keyword 到搜索框
    const kw = searchParams.get("keyword") ?? "";
    setKeywordDraft(kw);
  }, [searchParams]);

  const selectedKey = useMemo(() => {
    if (pathname.startsWith("/admin")) return "admin";
    if (pathname.startsWith("/stocks")) return "stocks";
    if (pathname.startsWith("/market")) return "market";
    if (pathname.startsWith("/trader-decision")) return "trader-decision";
    if (pathname.startsWith("/research")) return "research";
    if (pathname.startsWith("/backtest")) return "backtest";
    return role === "admin" ? "admin" : role === "research" ? "stocks" : "market";
  }, [pathname]);

  const resolvedTitle = useMemo(() => {
    const map: Record<string, string> = {
      admin: "系统管理",
      market: "市场总览",
      stocks: "股票",
      "trader-decision": "交易决策",
      research: "因子研究",
      backtest: "回测",
    };
    return map[selectedKey] ?? title;
  }, [selectedKey, title]);

  const items = useMemo<MenuProps["items"]>(
    () =>
      [
        role === "admin"
          ? {
              key: "admin",
              icon: <SettingOutlined />,
              label: <Link href="/admin">系统管理</Link>,
            }
          : null,
        role !== "admin"
          ? {
              key: "market",
              icon: <AppstoreOutlined />,
              label: <Link href="/market">市场总览</Link>,
            }
          : null,
        role !== "admin"
          ? {
              key: "stocks",
              icon: <StockOutlined />,
              label: <Link href="/stocks">股票</Link>,
            }
          : null,
        {
          key: "trader-decision",
          icon: <ThunderboltOutlined />,
          label: <Link href="/trader-decision">交易决策</Link>,
        },
        role === "research"
          ? { key: "research", icon: <FundOutlined />, label: "因子研究" }
          : null,
        role === "research"
          ? {
              key: "backtest",
              icon: <BarChartOutlined />,
              label: <Link href="/backtest">回测</Link>,
            }
          : null,
      ].filter(Boolean) as MenuProps["items"],
    [role]
  );

  useEffect(() => {
    // 简单“工作区”守卫：不同角色落到自己的默认页面
    if (role === "admin") {
      if (!pathname.startsWith("/admin") && !pathname.startsWith("/trader-decision")) {
        router.replace("/admin");
      }
    } else if (role === "research") {
      if (pathname.startsWith("/admin")) router.replace("/stocks");
    } else {
      if (pathname.startsWith("/admin")) router.replace("/market");
    }
  }, [pathname, role, router]);

  const onSearch = () => {
    const kw = keywordDraft.trim();
    const url = kw ? `/stocks?keyword=${encodeURIComponent(kw)}` : "/stocks";
    router.push(url);
  };

  return (
    <Layout style={{ height: "100vh", overflow: "hidden" }}>
      <Sider width={220} breakpoint="lg" collapsedWidth={56} theme="dark">
        <div
          style={{
            height: HEADER_HEIGHT,
            display: "flex",
            alignItems: "center",
            padding: "0 16px",
          }}
        >
          <Typography.Text strong style={{ color: "#fff" }}>
            Quant AI
          </Typography.Text>
        </div>
        <div style={{ paddingTop: 24 }}>
          <Menu theme="dark" mode="inline" selectedKeys={[selectedKey]} items={items} />
        </div>
      </Sider>

      <Layout style={{ height: "100%" }}>
        <Header
          style={{
            height: HEADER_HEIGHT,
            paddingInline: 24,
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <Typography.Title level={5} style={{ margin: 0, color: "#fff" }}>
            {resolvedTitle}
          </Typography.Title>

          <Input
            style={{ maxWidth: 520 }}
            placeholder="搜索股票：名称/代码（例如：银行、000001）"
            prefix={<SearchOutlined />}
            value={keywordDraft}
            onChange={(e) => setKeywordDraft(e.target.value)}
            onPressEnter={onSearch}
            allowClear
          />

          <div style={{ flex: 1 }} />

          <Select
            value={role}
            onChange={(v) => setRole(v)}
            style={{ width: 140 }}
            options={[
              { value: "admin", label: "管理员" },
              { value: "research", label: "量化研究员" },
              { value: "trade", label: "交易员" },
            ]}
          />

          <Space size={8} align="center">
            {theme === "dark" ? (
              <MoonOutlined style={{ color: "#fff" }} />
            ) : (
              <SunOutlined style={{ color: "#fff" }} />
            )}
            <Switch
              checked={theme === "dark"}
              onChange={toggleTheme}
              checkedChildren="暗"
              unCheckedChildren="亮"
            />
          </Space>
        </Header>

        <Content style={{ padding: 24, overflow: "auto" }}>{children}</Content>
      </Layout>
    </Layout>
  );
}

