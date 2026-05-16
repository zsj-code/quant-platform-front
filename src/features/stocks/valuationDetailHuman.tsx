"use client";

import { Card, Descriptions, Space, Typography } from "antd";
import type { DescriptionsProps } from "antd";
import { formatValuationValue } from "@/features/stocks/valuationMainFields";

/** 后端字段 → 中文说明（人话标题） */
const LABELS: Record<string, string> = {
  id: "记录编号",
  secCode: "证券代码",
  symbol: "交易代码",
  stockName: "证券简称",
  stockCode: "内部代码",
  name: "名称",
  tradeDate: "交易日期",
  snapshotTime: "数据快照时间",
  snapshotAt: "快照时间",
  updateTime: "更新时间",
  createdAt: "创建时间",
  pe: "市盈率 PE",
  peTtm: "市盈率 PE（滚动 TTM）",
  peTTM: "市盈率 PE（滚动 TTM）",
  peLf: "市盈率 PE（静态）",
  peStatic: "市盈率 PE（静态）",
  pb: "市净率 PB",
  pbLf: "市净率 PB（最新财报）",
  ps: "市销率 PS",
  psTtm: "市销率 PS（滚动 TTM）",
  pcf: "市现率 PCF",
  dividendYield: "股息率",
  dvRatio: "股息率",
  dyr: "股息率",
  totalMv: "总市值",
  totalMarketValue: "总市值",
  mktCap: "总市值",
  circMv: "流通市值",
  freeFloatMv: "自由流通市值",
  industryPe: "行业平均市盈率",
  industryPb: "行业平均市净率",
  pePercentile: "市盈率历史分位",
  pbPercentile: "市净率历史分位",
  psPercentile: "市销率历史分位",
  source: "数据来源",
  remark: "备注",
};

function labelForKey(key: string): string {
  if (LABELS[key]) return LABELS[key];
  const lower = key.toLowerCase();
  const hit = Object.keys(LABELS).find((k) => k.toLowerCase() === lower);
  if (hit) return LABELS[hit]!;
  return key.replace(/([A-Z])/g, " $1").replace(/_/g, " ").trim();
}

function isIsoOrDateLike(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}/.test(s) || /^\d{4}\/\d{2}\/\d{2}/.test(s);
}

function formatDetailValue(key: string, v: unknown): string {
  if (v === null || v === undefined) return "—";
  if (typeof v === "string") {
    const t = v.trim();
    if (t && isIsoOrDateLike(t)) {
      const d = new Date(t);
      if (!Number.isNaN(d.getTime())) {
        return t.length <= 10 ? t : d.toLocaleString("zh-CN");
      }
    }
    return t || "—";
  }
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return "—";
    const kl = key.toLowerCase();
    if (/percentile|分位|ratio|rate|yield|dv|dyr|yield$/i.test(kl) && v >= 0 && v <= 1) {
      return `${(v * 100).toFixed(2)}%（小数已换算为百分比）`;
    }
    if (/yield|股息|dividend/i.test(kl) && v < 1 && v > 0) {
      return `${(v * 100).toFixed(2)}%`;
    }
    if (/mv|cap|市值|marketvalue/i.test(kl) && v > 1e6) {
      const yi = v / 1e8;
      return `${yi.toFixed(2)} 亿元（原值按元估算）`;
    }
    return String(v);
  }
  if (typeof v === "boolean") return v ? "是" : "否";
  if (typeof v === "object") {
    try {
      return JSON.stringify(v, null, 2);
    } catch {
      return String(v);
    }
  }
  return String(v);
}

const SEC_SNAPSHOT_EXACT = new Set([
  "id",
  "secCode",
  "symbol",
  "stockName",
  "stockCode",
  "name",
  "tradeDate",
  "updateTime",
  "createdAt",
  "snapshotTime",
  "snapshotAt",
]);

/** 展示顺序：越靠前越重要；避免宽泛前缀误匹配（如 name 匹配 namespace） */
const GROUP_ORDER: { title: string; test: (key: string) => boolean }[] = [
  {
    title: "证券与快照",
    test: (k) =>
      SEC_SNAPSHOT_EXACT.has(k) ||
      (k.toLowerCase().startsWith("snapshot") && k.toLowerCase() !== "snapshotcount"),
  },
  {
    title: "估值比率",
    test: (k) =>
      /^(pe|pb|ps|pcf)(?=[A-Z_]|$)/i.test(k) ||
      /^(dividend|dv|dyr|yield)/i.test(k),
  },
  {
    title: "市值与规模",
    test: (k) => /mv|cap|市值/i.test(k) || /^mkt/i.test(k),
  },
  {
    title: "行业与分位",
    test: (k) => /industry|percentile|分位/i.test(k),
  },
];

function groupKeys(keys: string[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  const rest: string[] = [];

  for (const k of keys) {
    let placed = false;
    for (const g of GROUP_ORDER) {
      if (g.test(k)) {
        const arr = map.get(g.title) ?? [];
        arr.push(k);
        map.set(g.title, arr);
        placed = true;
        break;
      }
    }
    if (!placed) rest.push(k);
  }
  if (rest.length) map.set("其他", rest.sort((a, b) => a.localeCompare(b)));
  return map;
}

export function ValuationDetailHumanView({
  data,
}: {
  data: Record<string, unknown> | null;
}) {
  if (!data || typeof data !== "object") {
    return <Typography.Text type="secondary">暂无数据</Typography.Text>;
  }

  const keys = Object.keys(data).filter((k) => data[k] !== undefined);
  keys.sort((a, b) => a.localeCompare(b));
  const groups = groupKeys(keys);

  const cards: { title: string; items: DescriptionsProps["items"] }[] = [];

  for (const g of GROUP_ORDER) {
    const ks = groups.get(g.title);
    if (ks?.length) {
      cards.push({
        title: g.title,
        items: ks.map((key) => ({
          key,
          label: labelForKey(key),
          children: (
            <Typography.Text style={{ whiteSpace: "pre-wrap" }}>
              {formatDetailValue(key, data[key])}
            </Typography.Text>
          ),
        })),
      });
    }
  }
  const other = groups.get("其他");
  if (other?.length) {
    cards.push({
      title: "其他字段",
      items: other.map((key) => ({
        key,
        label: labelForKey(key),
        children: (
          <Typography.Text style={{ whiteSpace: "pre-wrap" }}>
            {formatDetailValue(key, data[key])}
          </Typography.Text>
        ),
      })),
    });
  }

  return (
    <Space orientation="vertical" size={12} style={{ width: "100%" }}>
      <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
        以下为该条估值快照的完整字段，已按类别整理；数值中的单位、百分比已在说明中尽量换算为日常读法。
      </Typography.Paragraph>
      {cards.map((c) => (
        <Card key={c.title} size="small" title={c.title}>
          <Descriptions
            size="small"
            bordered
            column={{ xs: 1, sm: 1, md: 2 }}
            items={c.items}
          />
        </Card>
      ))}
    </Space>
  );
}

export function valuationDetailPrettyJson(data: Record<string, unknown> | null): string {
  if (!data) return "";
  try {
    return JSON.stringify(data, null, 2);
  } catch {
    return formatValuationValue(data);
  }
}
