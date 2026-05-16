"use client";

import { getHealth } from "@/features/health/api";
import {
  Button,
  Card,
  Descriptions,
  Space,
  Switch,
  Tag,
  Typography,
  message,
} from "antd";
import { useEffect, useState } from "react";

function StatusTag({ value }: { value?: string }) {
  const v = value ?? "UNKNOWN";
  const color = v === "UP" ? "green" : v === "DOWN" ? "red" : "default";
  return <Tag color={color}>{v}</Tag>;
}

export default function HealthPanel() {
  const [msg, contextHolder] = message.useMessage();
  const [checkDb, setCheckDb] = useState(true);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Awaited<ReturnType<typeof getHealth>> | null>(
    null
  );

  const load = async () => {
    setLoading(true);
    try {
      const d = await getHealth({ checkDb });
      setData(d);
    } catch (e) {
      msg.error(
        `健康检查失败：${e instanceof Error ? e.message : "unknown error"}`
      );
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkDb]);

  return (
    <Card
      title="系统健康"
      variant="outlined"
      extra={
        <Space size={12} align="center">
          <Space size={6} align="center">
            <Typography.Text type="secondary">检查 DB</Typography.Text>
            <Switch size="small" checked={checkDb} onChange={setCheckDb} />
          </Space>
          <Button size="small" onClick={load} loading={loading}>
            刷新
          </Button>
        </Space>
      }
    >
      {contextHolder}
      <Descriptions size="small" column={1} bordered>
        <Descriptions.Item label="App">{data?.app ?? "—"}</Descriptions.Item>
        <Descriptions.Item label="Time">{data?.time ?? "—"}</Descriptions.Item>
        <Descriptions.Item label="Status">
          <StatusTag value={data?.status} />
        </Descriptions.Item>
        <Descriptions.Item label="DB">
          {checkDb ? <StatusTag value={data?.db} /> : "—"}
        </Descriptions.Item>
      </Descriptions>
    </Card>
  );
}

