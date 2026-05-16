"use client";

import KlineBarsChart from "@/components/charts/KlineBarsChart";
import { CopyOutlined } from "@ant-design/icons";
import {
  Alert,
  Button,
  Card,
  Collapse,
  Descriptions,
  Empty,
  Progress,
  Space,
  Typography,
} from "antd";
import { mapRecentDailyBarsToKline } from "./mapBars";
import type {
  FundamentalAgent,
  RiskAgent,
  SentimentAgent,
  TechnicalAgent,
} from "./types";

function fmtScalar(v: unknown): string {
  if (v === null || v === undefined) return "—";
  if (typeof v === "number" && Number.isFinite(v)) {
    if (Math.abs(v) >= 1e8 || (Math.abs(v) < 1e-4 && v !== 0)) return v.toExponential(4);
    return Number.isInteger(v) ? String(v) : v.toFixed(4).replace(/\.?0+$/, "");
  }
  if (typeof v === "boolean") return v ? "是" : "否";
  if (typeof v === "string") return v.length > 200 ? `${v.slice(0, 200)}…` : v;
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

const LONG_KEYS = new Set([
  "detailNote",
  "llmInsight",
  "reason",
  "llmSummary",
  "detail",
]);

function recordToDescItems(
  obj: Record<string, unknown> | null | undefined,
  skip: Set<string>
) {
  if (!obj) return [];
  return Object.entries(obj)
    .filter(([k]) => !skip.has(k) && !LONG_KEYS.has(k))
    .filter(([, v]) => typeof v !== "object" || v === null)
    .map(([k, v]) => ({
      key: k,
      label: k,
      children: <Typography.Text copyable={{ text: fmtScalar(v) }}>{fmtScalar(v)}</Typography.Text>,
    }));
}

function LongTextBlock({
  title,
  text,
}: {
  title: string;
  text: string | undefined | null;
}) {
  if (!text?.trim()) return null;
  const t = text.trim();
  return (
    <Collapse
      size="small"
      items={[
        {
          key: "1",
          label: title,
          children: (
            <Space orientation="vertical" size={8} style={{ width: "100%" }}>
              <Typography.Paragraph
                style={{ marginBottom: 0, whiteSpace: "pre-wrap" }}
                ellipsis={{ rows: 6, expandable: true, symbol: "展开" }}
              >
                {t}
              </Typography.Paragraph>
              <Button size="small" icon={<CopyOutlined />} onClick={() => navigator.clipboard.writeText(t)}>
                复制全文
              </Button>
            </Space>
          ),
        },
      ]}
    />
  );
}

export function AgentFundamental({ data }: { data: FundamentalAgent | null | undefined }) {
  if (!data || typeof data !== "object") {
    return <Empty description="暂无基本面数据" />;
  }
  const skip = new Set<string>(["detailNote", "llmInsight"]);
  const items = recordToDescItems(data as Record<string, unknown>, skip);
  return (
    <Space orientation="vertical" size={12} style={{ width: "100%" }}>
      {items.length > 0 ? (
        <Descriptions bordered size="small" column={2} items={items} />
      ) : (
        <Empty description="无数值字段" />
      )}
      <LongTextBlock title="备注 detailNote" text={data.detailNote} />
      <LongTextBlock title="模型解读 llmInsight" text={data.llmInsight} />
    </Space>
  );
}

export function AgentTechnical({
  data,
  code,
}: {
  data: TechnicalAgent | null | undefined;
  code: string;
}) {
  if (!data || typeof data !== "object") {
    return <Empty description="暂无技术面数据" />;
  }
  const skip = new Set<string>(["recentDailyBars", "detailNote", "llmInsight"]);
  const items = recordToDescItems(data as Record<string, unknown>, skip);
  const bars = mapRecentDailyBarsToKline(data.recentDailyBars, code);
  return (
    <Space orientation="vertical" size={12} style={{ width: "100%" }}>
      {items.length > 0 ? (
        <Descriptions bordered size="small" column={2} items={items} />
      ) : null}
      {bars.length > 0 ? (
        <Card size="small" title="近期日 K（recentDailyBars）">
          <KlineBarsChart bars={bars} height={280} />
        </Card>
      ) : (
        <Typography.Text type="secondary">无 recentDailyBars，无法绘制 K 线</Typography.Text>
      )}
      <LongTextBlock title="备注 detailNote" text={data.detailNote} />
      <LongTextBlock title="模型解读 llmInsight" text={data.llmInsight} />
    </Space>
  );
}

export function AgentSentiment({ data }: { data: SentimentAgent | null | undefined }) {
  if (!data || typeof data !== "object") {
    return <Empty description="暂无情绪面数据" />;
  }
  const skip = new Set<string>(["detailNote", "llmInsight"]);
  const items = recordToDescItems(data as Record<string, unknown>, skip);
  const idx = data.sentimentIndex;
  const pct =
    typeof idx === "number" && Number.isFinite(idx)
      ? idx <= 1 && idx >= 0
        ? idx * 100
        : Math.min(100, Math.max(0, idx))
      : null;
  return (
    <Space orientation="vertical" size={12} style={{ width: "100%" }}>
      {pct !== null ? (
        <div>
          <Typography.Text type="secondary">情绪指数</Typography.Text>
          <Progress percent={pct} size="small" />
        </div>
      ) : null}
      {items.length > 0 ? (
        <Descriptions bordered size="small" column={2} items={items} />
      ) : null}
      <LongTextBlock title="备注 detailNote" text={data.detailNote} />
      <LongTextBlock title="模型解读 llmInsight" text={data.llmInsight} />
    </Space>
  );
}

export function AgentRisk({ data }: { data: RiskAgent | null | undefined }) {
  if (!data || typeof data !== "object") {
    return <Empty description="暂无风控数据" />;
  }
  const skip = new Set<string>(["detailNote", "llmInsight", "tPlusOneSettlementNote"]);
  const items = recordToDescItems(data as Record<string, unknown>, skip);
  return (
    <Space orientation="vertical" size={12} style={{ width: "100%" }}>
      {data.tPlusOneSettlementNote?.trim() ? (
        <Alert
          type="warning"
          showIcon
          message="T+1 交收提示"
          description={
            <Typography.Paragraph style={{ marginBottom: 0, whiteSpace: "pre-wrap" }}>
              {data.tPlusOneSettlementNote}
            </Typography.Paragraph>
          }
        />
      ) : null}
      {items.length > 0 ? (
        <Descriptions bordered size="small" column={2} items={items} />
      ) : null}
      <LongTextBlock title="备注 detailNote" text={data.detailNote} />
      <LongTextBlock title="模型解读 llmInsight" text={data.llmInsight} />
    </Space>
  );
}
