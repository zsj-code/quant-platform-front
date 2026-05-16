"use client";

import KlineBarsChart from "@/components/charts/KlineBarsChart";
import NetProfitYoYBar from "@/components/charts/NetProfitYoYBar";
import {
  getFinancialStatementDetail,
  getFinancialStatementReportDates,
  getFinancialStatements,
  getStockAnnouncementsPage,
} from "@/features/fundamental/api";
import {
  getStockDetail,
  getStockIndustryValuationByCode,
  getStockValuationSnapshotBySecCode,
} from "@/features/stocks/api";
import {
  extractIndustryValuationRows,
  extractMainValuationRows,
  formatIndustryValuationCell,
  formatValuationValue,
} from "@/features/stocks/valuationMainFields";
import { INCOME_FIELD_DICT } from "@/features/fundamental/incomeDict";
import { BALANCE_FIELD_DICT } from "@/features/fundamental/balanceDict";
import { CASHFLOW_FIELD_DICT } from "@/features/fundamental/cashflowDict";
import StockTraderDecisionsPanel from "@/features/trader-decisions/StockTraderDecisionsPanel";
import { getKlineBarsList } from "@/features/kline/api";
import type { IntervalType, KlineBar } from "@/lib/types";
import type {
  FinancialStatement,
  Stock,
  StockIndustryValuation,
  StockValuationSnapshot,
} from "@/lib/types";
import {
  DatePicker,
  Drawer,
  Empty,
  Segmented,
  Space,
  Spin,
  Tag,
  Typography,
  Descriptions,
  Tabs,
  Card,
  Button,
  Divider,
  Row,
  Col,
  Statistic,
  Select,
  Modal,
  Collapse,
  Table,
  message,
} from "antd";
import type { TableColumnsType } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type UIEventHandler,
} from "react";

const { RangePicker } = DatePicker;

const BACKEND_TIME_FORMAT = "YYYY-MM-DD HH:mm:ss";
const DEFAULT_RANGE_MONTHS = 12;
/** 公告滚动分页：每页条数 */
const ANNOUNCEMENT_PAGE_SIZE = 15;

function formatMoneyYi(v: unknown) {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  if (!Number.isFinite(n)) return "—";
  return `${(n / 1e8).toFixed(2)} 亿`;
}

function formatNumber(v: unknown) {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("zh-CN");
}

function formatPercent(v: unknown) {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  if (!Number.isFinite(n)) return "—";
  return `${n.toFixed(2)}%`;
}

/** 总市值类字段用「亿」，其余用通用格式化 */
function formatValuationMainCell(row: { key: string; value: unknown }) {
  if (/totalMv|totalMarketValue|mktCap|marketCap|total_mv/i.test(row.key)) {
    return formatMoneyYi(row.value);
  }
  return formatValuationValue(row.value);
}

function pickAnnouncementStr(row: Record<string, unknown>, keys: string[]) {
  for (const k of keys) {
    const v = row[k];
    if (v != null && String(v).trim() !== "") return String(v);
  }
  return "—";
}

function safeParseJsonObject(raw: string): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

/** 某报表类型下所有报告期，新→旧 */
function listSortedReportDatesDesc(statements: FinancialStatement[], reportType: string): string[] {
  return Array.from(
    new Set(
      statements
        .filter((s) => String(s.reportType) === reportType)
        .map((s) => String(s.reportDate).slice(0, 10))
    )
  ).sort((a, b) => b.localeCompare(a));
}

function findPrevReportDate(sortedDesc: string[], current: string): string | null {
  const i = sortedDesc.indexOf(current);
  if (i < 0 || i >= sortedDesc.length - 1) return null;
  return sortedDesc[i + 1];
}

/** 去年同期：优先减一年同日；若无则同月同日不同年 */
function findYoyReportDate(sortedDesc: string[], current: string): string | null {
  const exact = dayjs(current).subtract(1, "year").format("YYYY-MM-DD");
  if (sortedDesc.includes(exact)) return exact;
  const y1 = String(dayjs(current).year() - 1);
  const md = current.slice(5);
  return sortedDesc.find((d) => d.startsWith(y1) && d.slice(5) === md) ?? null;
}

function statementJsonAt(
  statements: FinancialStatement[],
  reportType: string,
  dateStr: string
): Record<string, unknown> | null {
  const row = statements.find(
    (s) => String(s.reportType) === reportType && String(s.reportDate).slice(0, 10) === dateStr
  );
  return row?.rawJson ? safeParseJsonObject(row.rawJson) : null;
}

/** 金额/同口径数值的环比、同比增速（%） */
function formatMomYoyPct(
  current: number,
  prev: number | undefined,
  yoy: number | undefined
): { mom: string; yoy: string } {
  const pct = (cur: number, base: number | undefined) => {
    if (!Number.isFinite(cur) || base === undefined || !Number.isFinite(base)) return "—";
    if (base === 0) return cur === 0 ? "0.00%" : "—";
    return formatPercent(((cur - base) / Math.abs(base)) * 100);
  };
  return {
    mom: pct(current, prev),
    yoy: pct(current, yoy),
  };
}

function FsMomYoyHint({ mom, yoy }: { mom: string; yoy: string }) {
  return (
    <Typography.Text type="secondary" style={{ fontSize: 12, display: "block", marginTop: 4 }}>
      环比：{mom}　同比：{yoy}
    </Typography.Text>
  );
}

function reportTypeTitle(type: string, latest?: FinancialStatement) {
  const desc = latest?.reportTypeDesc?.trim();
  if (desc) return desc;
  const map: Record<string, string> = {
    INCOME: "利润表",
    CASHFLOW: "现金流量表",
    BALANCE: "资产负债表",
  };
  return map[type] ?? type;
}

function pickJsonNumber(obj: Record<string, unknown> | null, key: string) {
  if (!obj) return NaN;
  const v = obj[key];
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim() !== "") return Number(v);
  return NaN;
}

/** 资产负债表中比率字段可能是小数或百分数口径，与 FinancialStatementsView(BALANCE) 一致 */
function formatBalanceSheetRatioFromJson(json: Record<string, unknown>, key: string) {
  const n = pickJsonNumber(json, key);
  if (!Number.isFinite(n)) return "—";
  return n > 1 ? formatPercent(n) : formatPercent(n * 100);
}

function pickJsonString(obj: Record<string, unknown> | null, key: string) {
  if (!obj) return "";
  const v = obj[key];
  return typeof v === "string" ? v : v == null ? "" : String(v);
}

/** 营业收入金额：部分行业/银行只披露营业总收入或利息净收入，OPERATE_INCOME 为空 */
const REVENUE_AMOUNT_KEYS = ["OPERATE_INCOME", "TOTAL_OPERATE_INCOME", "INTEREST_NI"] as const;

function pickJsonRevenueAmount(obj: Record<string, unknown> | null): unknown {
  if (!obj) return undefined;
  for (const k of REVENUE_AMOUNT_KEYS) {
    if (Number.isFinite(pickJsonNumber(obj, k))) return obj[k];
  }
  return undefined;
}

function jsonRevenueSourceNote(obj: Record<string, unknown> | null): string | null {
  if (!obj) return null;
  if (Number.isFinite(pickJsonNumber(obj, "OPERATE_INCOME"))) return null;
  for (const k of REVENUE_AMOUNT_KEYS) {
    if (k === "OPERATE_INCOME") continue;
    if (!Number.isFinite(pickJsonNumber(obj, k))) continue;
    if (k === "TOTAL_OPERATE_INCOME") {
      return "口径：营业总收入（数据源未单独填「营业收入」）";
    }
    if (k === "INTEREST_NI") {
      return "口径：利息净收入（银行类常见）";
    }
    return `口径：${k}`;
  }
  return null;
}

const REVENUE_YOY_KEYS = ["TOI_RATIO", "TOTAL_OPERATE_INCOME_RATIO"] as const;

function pickJsonRevenueYoY(obj: Record<string, unknown> | null): unknown {
  if (!obj) return undefined;
  for (const k of REVENUE_YOY_KEYS) {
    if (Number.isFinite(pickJsonNumber(obj, k))) return obj[k];
  }
  return undefined;
}

/** 与 pickJsonRevenueAmount 同口径的营业收入数值（用于环比/同比计算） */
function pickJsonRevenueAmountNumber(obj: Record<string, unknown> | null): number {
  if (!obj) return NaN;
  for (const k of REVENUE_AMOUNT_KEYS) {
    const n = pickJsonNumber(obj, k);
    if (Number.isFinite(n)) return n;
  }
  return NaN;
}

function renderDetailHumanReadable(
  detail: FinancialStatement,
  json: Record<string, unknown> | null
) {
  const reportType = String(detail.reportType);
  const reportTypeDesc = detail.reportTypeDesc ?? reportTypeTitle(reportType);

  const header = (
    <Descriptions
      size="small"
      bordered
      column={3}
      items={[
        {
          key: "reportType",
          label: "报表类型",
          children: detail.reportTypeDesc ?? detail.reportType,
        },
        { key: "reportDate", label: "报告期", children: detail.reportDate ?? "—" },
        { key: "notice", label: "公告日", children: pickJsonString(json, "NOTICE_DATE") || "—" },
        { key: "industry", label: "行业", children: pickJsonString(json, "INDUSTRY_NAME") || "—" },
        { key: "fetchedAt", label: "抓取时间", children: detail.fetchedAt ?? "—" },
        { key: "source", label: "来源表", children: detail.sourceReportName ?? "—" },
      ]}
    />
  );

  if (!json) {
    return header;
  }

  if (reportType === "INCOME") {
    type RowItem = { key: string; label: string; desc?: string; value: string };
    const rows: RowItem[] = Object.keys(json)
      .sort((a, b) => a.localeCompare(b))
      .map((k) => {
        const meta = INCOME_FIELD_DICT[k];
        const label = meta?.label ?? k;
        const desc = meta?.desc;
        const fmt = meta?.format ?? (k.endsWith("_RATIO") ? "percent" : "text");

        const raw = json[k];
        let value = "—";
        if (raw == null) value = "—";
        else if (fmt === "moneyYi") value = formatMoneyYi(raw);
        else if (fmt === "percent") value = formatPercent(raw);
        else if (fmt === "number") value = formatNumber(raw);
        else value = String(raw);

        return { key: k, label, desc, value };
      });

    const revenueNote = jsonRevenueSourceNote(json);

    return (
      <Space orientation="vertical" size={12} style={{ width: "100%" }}>
        {header}

        <Row gutter={[12, 12]}>
          <Col xs={24} sm={12} xl={8}>
            <Card size="small" title="营业收入" styles={{ body: { padding: 12 } }}>
              <Statistic value={formatMoneyYi(pickJsonRevenueAmount(json))} />
              {revenueNote ? (
                <Typography.Paragraph type="secondary" style={{ marginBottom: 8, fontSize: 12 }}>
                  {revenueNote}
                </Typography.Paragraph>
              ) : null}
              <Typography.Text type="secondary">
                变动：{formatPercent(pickJsonRevenueYoY(json))}
              </Typography.Text>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={8}>
            <Card size="small" title="营业利润" styles={{ body: { padding: 12 } }}>
              <Statistic value={formatMoneyYi(json["OPERATE_PROFIT"])} />
              <Typography.Text type="secondary">
                变动：{formatPercent(json["OPERATE_PROFIT_RATIO"])}
              </Typography.Text>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={8}>
            <Card size="small" title="归母净利润" styles={{ body: { padding: 12 } }}>
              <Statistic value={formatMoneyYi(json["PARENT_NETPROFIT"])} />
              <Typography.Text type="secondary">
                变动：{formatPercent(json["PARENT_NETPROFIT_RATIO"])}
              </Typography.Text>
            </Card>
          </Col>
        </Row>

        <Card
          size="small"
          title={`${reportTypeDesc}字段释义（本期出现的字段）`}
          styles={{ body: { padding: 0 } }}
        >
          <Table<RowItem>
            rowKey="key"
            size="small"
            pagination={{ pageSize: 20, showSizeChanger: true }}
            columns={[
              {
                title: "字段含义",
                dataIndex: "label",
                width: 320,
                render: (_: unknown, record: RowItem) => `${record.label}(${record.key})`,
              },
              { title: "数值", dataIndex: "value", width: 160 },
            ]}
            dataSource={rows}
          />
        </Card>
      </Space>
    );
  }

  if (reportType === "CASHFLOW") {
    type RowItem = { key: string; label: string; desc?: string; value: string };
    const rows: RowItem[] = Object.keys(json)
      .sort((a, b) => a.localeCompare(b))
      .map((k) => {
        const meta = CASHFLOW_FIELD_DICT[k];
        const label = meta?.label ?? k;
        const desc = meta?.desc;
        const fmt = meta?.format ?? (k.endsWith("_RATIO") ? "percent" : "text");

        const raw = json[k];
        let value = "—";
        if (raw == null) value = "—";
        else if (fmt === "moneyYi") value = formatMoneyYi(raw);
        else if (fmt === "percent") value = formatPercent(raw);
        else if (fmt === "number") value = formatNumber(raw);
        else value = String(raw);

        return { key: k, label, desc, value };
      });

    return (
      <Space orientation="vertical" size={12} style={{ width: "100%" }}>
        {header}
        <Row gutter={[12, 12]}>
          <Col xs={24} sm={12} xl={8}>
            <Card size="small" title="经营活动净现金流" styles={{ body: { padding: 12 } }}>
              <Statistic value={formatMoneyYi(json["NETCASH_OPERATE"])} />
              <Typography.Text type="secondary">
                变动：{formatPercent(json["NETCASH_OPERATE_RATIO"])}
              </Typography.Text>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={8}>
            <Card size="small" title="投资活动净现金流" styles={{ body: { padding: 12 } }}>
              <Statistic value={formatMoneyYi(json["NETCASH_INVEST"])} />
              <Typography.Text type="secondary">
                变动：{formatPercent(json["NETCASH_INVEST_RATIO"])}
              </Typography.Text>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={8}>
            <Card size="small" title="筹资活动净现金流" styles={{ body: { padding: 12 } }}>
              <Statistic value={formatMoneyYi(json["NETCASH_FINANCE"])} />
              <Typography.Text type="secondary">
                变动：{formatPercent(json["NETCASH_FINANCE_RATIO"])}
              </Typography.Text>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={8}>
            <Card size="small" title="现金净增加额" styles={{ body: { padding: 12 } }}>
              <Statistic value={formatMoneyYi(json["CCE_ADD"])} />
              <Typography.Text type="secondary">
                变动：{formatPercent(json["CCE_ADD_RATIO"])}
              </Typography.Text>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={8}>
            <Card size="small" title="销售商品/提供劳务收到的现金" styles={{ body: { padding: 12 } }}>
              <Statistic value={formatMoneyYi(json["SALES_SERVICES"])} />
              <Typography.Text type="secondary">
                变动：{formatPercent(json["SALES_SERVICES_RATIO"])}
              </Typography.Text>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={8}>
            <Card size="small" title="支付给职工的现金" styles={{ body: { padding: 12 } }}>
              <Statistic value={formatMoneyYi(json["PAY_STAFF_CASH"])} />
            </Card>
          </Col>
        </Row>

        <Card
          size="small"
          title={`${reportTypeDesc}字段释义（本期出现的字段）`}
          styles={{ body: { padding: 0 } }}
        >
          <Table<RowItem>
            rowKey="key"
            size="small"
            pagination={{ pageSize: 20, showSizeChanger: true }}
            columns={[
              {
                title: "字段含义",
                dataIndex: "label",
                width: 320,
                render: (_: unknown, record: RowItem) => `${record.label}(${record.key})`,
              },
              { title: "数值", dataIndex: "value", width: 160 },
            ]}
            dataSource={rows}
          />
        </Card>
      </Space>
    );
  }

  if (reportType === "BALANCE") {
    type RowItem = { key: string; label: string; desc?: string; value: string };
    const rows: RowItem[] = Object.keys(json)
      .sort((a, b) => a.localeCompare(b))
      .map((k) => {
        const meta = BALANCE_FIELD_DICT[k];
        const label = meta?.label ?? k;
        const desc = meta?.desc;
        const fmt = meta?.format ?? (k.endsWith("_RATIO") ? "percent" : "text");

        const raw = json[k];
        let value = "—";
        if (raw == null) value = "—";
        else if (fmt === "moneyYi") value = formatMoneyYi(raw);
        else if (fmt === "percent") value = formatPercent(raw);
        else if (fmt === "number") value = formatNumber(raw);
        else value = String(raw);

        return { key: k, label, desc, value };
      });

    return (
      <Space orientation="vertical" size={12} style={{ width: "100%" }}>
        {header}
        <Row gutter={[12, 12]}>
          <Col xs={24} sm={12} xl={8}>
            <Card size="small" title="总资产" styles={{ body: { padding: 12 } }}>
              <Statistic value={formatMoneyYi(json["TOTAL_ASSETS"])} />
              <Typography.Text type="secondary">
                变动：{formatPercent(json["TOTAL_ASSETS_RATIO"])}
              </Typography.Text>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={8}>
            <Card size="small" title="总负债" styles={{ body: { padding: 12 } }}>
              <Statistic value={formatMoneyYi(json["TOTAL_LIABILITIES"])} />
              <Typography.Text type="secondary">
                变动：{formatPercent(json["TOTAL_LIAB_RATIO"])}
              </Typography.Text>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={8}>
            <Card size="small" title="股东权益合计" styles={{ body: { padding: 12 } }}>
              <Statistic value={formatMoneyYi(json["TOTAL_EQUITY"])} />
              <Typography.Text type="secondary">
                变动：{formatPercent(json["TOTAL_EQUITY_RATIO"])}
              </Typography.Text>
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={8}>
            <Card size="small" title="资产负债率" styles={{ body: { padding: 12 } }}>
              <Statistic value={formatBalanceSheetRatioFromJson(json, "DEBT_ASSET_RATIO")} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={8}>
            <Card size="small" title="流动比率" styles={{ body: { padding: 12 } }}>
              <Statistic value={formatBalanceSheetRatioFromJson(json, "CURRENT_RATIO")} />
            </Card>
          </Col>
          <Col xs={24} sm={12} xl={8}>
            <Card size="small" title="货币资金" styles={{ body: { padding: 12 } }}>
              <Statistic value={formatMoneyYi(json["MONETARYFUNDS"])} />
              <Typography.Text type="secondary">
                变动：{formatPercent(json["MONETARYFUNDS_RATIO"])}
              </Typography.Text>
            </Card>
          </Col>
        </Row>

        <Card
          size="small"
          title={`${reportTypeDesc}字段释义（本期出现的字段）`}
          styles={{ body: { padding: 0 } }}
        >
          <Table<RowItem>
            rowKey="key"
            size="small"
            pagination={{ pageSize: 20, showSizeChanger: true }}
            columns={[
              {
                title: "字段含义",
                dataIndex: "label",
                width: 320,
                render: (_: unknown, record: RowItem) => `${record.label}(${record.key})`,
              },
              { title: "数值", dataIndex: "value", width: 160 },
            ]}
            dataSource={rows}
          />
        </Card>
      </Space>
    );
  }

  return header;
}

export type StockDrawerBottomTab = "finance" | "announcement" | "traderDecision";

export default function StockDrawer({
  open,
  stock,
  initialBottomTab,
  variant,
  onClose,
}: {
  open: boolean;
  stock: Stock | null;
  /** 下方 Tab 初始选中（默认「财务」） */
  initialBottomTab?: StockDrawerBottomTab;
  /** full：上 K 线下 Tab；klineOnly：仅 K 线（保留兼容） */
  variant?: "full" | "klineOnly";
  onClose: () => void;
}) {
  const [msg, contextHolder] = message.useMessage();
  const code = stock?.code ?? "";
  const [intervalType, setIntervalType] = useState<IntervalType>("D");
  const [loading, setLoading] = useState(false);
  const [bars, setBars] = useState<KlineBar[]>([]);
  const loadingRef = useRef(false);
  const announcementFetchLockRef = useRef(false);
  const [fsLoading, setFsLoading] = useState(false);
  const [reportDatesLoading, setReportDatesLoading] = useState(false);
  const [reportDates, setReportDates] = useState<string[]>([]);
  const [statements, setStatements] = useState<FinancialStatement[]>([]);
  const [bottomTab, setBottomTab] = useState<StockDrawerBottomTab>("finance");
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState<FinancialStatement | null>(null);
  const [latestReportDate, setLatestReportDate] = useState<string>("");
  const [stockDetailLoading, setStockDetailLoading] = useState(false);
  const [valuationLoading, setValuationLoading] = useState(false);
  const [valuation, setValuation] = useState<StockValuationSnapshot | null>(null);
  const [industryValuationLoading, setIndustryValuationLoading] = useState(false);
  const [industryValuation, setIndustryValuation] = useState<StockIndustryValuation | null>(
    null
  );
  const [announcementRecords, setAnnouncementRecords] = useState<
    Record<string, unknown>[]
  >([]);
  const [announcementTotal, setAnnouncementTotal] = useState(0);
  /** 已成功请求的最后一页页码（首屏为 1） */
  const [announcementPageLoaded, setAnnouncementPageLoaded] = useState(0);
  const [announcementLoading, setAnnouncementLoading] = useState(false);
  const [announcementLoadingMore, setAnnouncementLoadingMore] = useState(false);
  const [range, setRange] = useState<[Dayjs, Dayjs]>(() => [
    dayjs().subtract(DEFAULT_RANGE_MONTHS, "month").startOf("day"),
    dayjs().endOf("day"),
  ]);

  const startTime = useMemo(() => range[0].format(BACKEND_TIME_FORMAT), [range]);
  const endTime = useMemo(() => range[1].format(BACKEND_TIME_FORMAT), [range]);

  const statementsByType = useMemo(() => {
    const groups = new Map<string, FinancialStatement[]>();
    for (const s of statements) {
      const key = String(s.reportType ?? "UNKNOWN");
      const arr = groups.get(key) ?? [];
      arr.push(s);
      groups.set(key, arr);
    }
    const order = ["BALANCE", "INCOME", "CASHFLOW"];
    const keys = Array.from(groups.keys()).sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      if (ia === -1 && ib === -1) return a.localeCompare(b);
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
    return keys.map((k) => {
      const list = (groups.get(k) ?? []).slice().sort((a, b) =>
        String(b.reportDate).localeCompare(String(a.reportDate))
      );
      return { type: k, list, latest: list[0] };
    });
  }, [statements]);

  /** 接口 /report-dates 返回的报告期；若为空则从已加载财报推导，避免下拉与选中逻辑断裂 */
  const statementDerivedReportDates = useMemo(() => {
    const set = new Set<string>();
    for (const s of statements) {
      if (s.reportDate) set.add(String(s.reportDate).slice(0, 10));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [statements]);

  const effectiveReportDates = useMemo(() => {
    if (reportDates.length > 0) return reportDates;
    return statementDerivedReportDates;
  }, [reportDates, statementDerivedReportDates]);

  const [financialReportDate, setFinancialReportDate] = useState<string>("");

  useEffect(() => {
    setFinancialReportDate("");
  }, [code]);

  useEffect(() => {
    if (!open) return;
    if (variant === "klineOnly") return;
    const next = effectiveReportDates[0] ?? "";
    setFinancialReportDate((prev) => prev || next);
  }, [open, variant, effectiveReportDates]);

  useEffect(() => {
    if (!open) return;
    if (variant === "klineOnly") return;
    if (bottomTab !== "finance") return;
    const id = stock?.id ?? "";
    if (!id) return;

    let cancelled = false;
    setStockDetailLoading(true);
    (async () => {
      try {
        const d = await getStockDetail(id);
        const lr = (d.latestReportDate ?? "").slice(0, 10);
        if (!cancelled) setLatestReportDate(lr);
      } catch {
        if (!cancelled) setLatestReportDate("");
      } finally {
        if (!cancelled) setStockDetailLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, variant, bottomTab, stock?.id]);

  useEffect(() => {
    if (!open) return;
    if (variant === "klineOnly") return;
    if (bottomTab !== "finance") return;
    if (!latestReportDate) return;

    // 仅当「当前可选报告期」包含该日期时才同步（含接口为空时用财报推导的列表）
    if (effectiveReportDates.includes(latestReportDate)) {
      setFinancialReportDate(latestReportDate);
    }
  }, [open, variant, bottomTab, latestReportDate, effectiveReportDates]);

  const pickedStatements = useMemo(() => {
    const date = financialReportDate || effectiveReportDates[0] || "";
    const pick = (type: string) =>
      statements
        .filter((s) => String(s.reportType) === type)
        .slice()
        .sort((a, b) => String(b.reportDate).localeCompare(String(a.reportDate)))
        .find((s) => (date ? String(s.reportDate).slice(0, 10) === date : true));

    const income = pick("INCOME");
    const cashflow = pick("CASHFLOW");
    const balance = pick("BALANCE");

    return {
      reportDate: date || "—",
      income: { s: income, json: income?.rawJson ? safeParseJsonObject(income.rawJson) : null },
      cashflow: { s: cashflow, json: cashflow?.rawJson ? safeParseJsonObject(cashflow.rawJson) : null },
      balance: { s: balance, json: balance?.rawJson ? safeParseJsonObject(balance.rawJson) : null },
    };
  }, [effectiveReportDates, financialReportDate, statements]);

  /** 各表上一期 / 去年同期 JSON，用于环比、同比（按报表类型各自的报告期列表解析） */
  const periodJsonBridge = useMemo(() => {
    const cur = financialReportDate || effectiveReportDates[0] || "";
    const empty = { prevJson: null as Record<string, unknown> | null, yoyJson: null as Record<string, unknown> | null };
    if (!cur) {
      return {
        cur: "",
        INCOME: empty,
        CASHFLOW: empty,
        BALANCE: empty,
      };
    }
    const build = (t: "INCOME" | "CASHFLOW" | "BALANCE") => {
      const dates = listSortedReportDatesDesc(statements, t);
      const pd = findPrevReportDate(dates, cur);
      const yd = findYoyReportDate(dates, cur);
      return {
        prevJson: pd ? statementJsonAt(statements, t, pd) : null,
        yoyJson: yd ? statementJsonAt(statements, t, yd) : null,
      };
    };
    return {
      cur,
      INCOME: build("INCOME"),
      CASHFLOW: build("CASHFLOW"),
      BALANCE: build("BALANCE"),
    };
  }, [statements, financialReportDate, effectiveReportDates]);

  /** 与报告期下拉无关：仅随全量财报变化；避免每次渲染新建数组导致同比图重复计算/闪动 */
  const incomeStatementsForYoYChart = useMemo(
    () =>
      statements
        .filter((s) => String(s.reportType) === "INCOME")
        .map((s) => ({ reportDate: s.reportDate, rawJson: s.rawJson })),
    [statements]
  );

  const detailJson = useMemo(() => {
    const raw = detail?.rawJson ?? "";
    const parsed = raw ? safeParseJsonObject(raw) : null;
    return { raw, parsed };
  }, [detail?.rawJson]);

  const detailPrettyJson = useMemo(() => {
    const parsed = detailJson.parsed;
    if (!parsed) return detailJson.raw;
    return JSON.stringify(parsed, null, 2);
  }, [detailJson.parsed, detailJson.raw]);

  useEffect(() => {
    if (!open) return;
    if (!code) return;

    let cancelled = false;
    async function run() {
      setLoading(true);
      loadingRef.current = true;
      try {
        const list = await getKlineBarsList({
          code,
          intervalType,
          startTime,
          endTime,
        });
        if (!cancelled) setBars(list);
      } catch (e) {
        if (!cancelled) {
          setBars([]);
          msg.error(
            `K 线加载失败：${e instanceof Error ? e.message : "unknown error"}`
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
        loadingRef.current = false;
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [open, code, intervalType, startTime, endTime, msg]);

  useEffect(() => {
    if (!open) return;
    if (!code) return;
    if (variant === "klineOnly") return;

    let cancelled = false;
    async function run() {
      setReportDatesLoading(true);
      try {
        const data = await getFinancialStatementReportDates(code);
        const normalized = Array.isArray(data)
          ? data.map((d) => String(d).slice(0, 10)).filter(Boolean)
          : [];
        const sorted = Array.from(new Set(normalized)).sort((a, b) =>
          b.localeCompare(a)
        );
        if (!cancelled) setReportDates(sorted);
      } catch (e) {
        if (!cancelled) {
          setReportDates([]);
          msg.error(
            `报告期列表加载失败：${e instanceof Error ? e.message : "unknown error"}`
          );
        }
      } finally {
        if (!cancelled) setReportDatesLoading(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [open, code, msg, variant]);

  useEffect(() => {
    if (!open) return;
    if (!code) return;
    if (variant === "klineOnly") return;

    let cancelled = false;
    async function run() {
      setFsLoading(true);
      try {
        const data = await getFinancialStatements(code);
        if (!cancelled) setStatements(data);
      } catch (e) {
        if (!cancelled) {
          setStatements([]);
          msg.error(
            `财务报表加载失败：${e instanceof Error ? e.message : "unknown error"}`
          );
        }
      } finally {
        if (!cancelled) setFsLoading(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [open, code, msg, variant]);

  useEffect(() => {
    if (!open) return;
    if (!code) return;
    if (variant === "klineOnly") return;

    let cancelled = false;
    (async () => {
      setValuationLoading(true);
      setValuation(null);
      try {
        const data = await getStockValuationSnapshotBySecCode(code);
        if (cancelled) return;
        if (data && typeof data === "object" && !Array.isArray(data)) {
          setValuation(data);
        } else {
          setValuation(null);
        }
      } catch (e) {
        if (!cancelled) {
          setValuation(null);
          msg.error(
            `个股估值加载失败：${e instanceof Error ? e.message : "unknown error"}`
          );
        }
      } finally {
        if (!cancelled) setValuationLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, code, variant, msg]);

  useEffect(() => {
    if (!open) return;
    if (!code) return;
    if (variant === "klineOnly") return;

    let cancelled = false;
    (async () => {
      setIndustryValuationLoading(true);
      setIndustryValuation(null);
      try {
        const data = await getStockIndustryValuationByCode(code);
        if (cancelled) return;
        if (data && typeof data === "object" && !Array.isArray(data)) {
          setIndustryValuation(data);
        } else {
          setIndustryValuation(null);
        }
      } catch (e) {
        if (!cancelled) {
          setIndustryValuation(null);
          msg.error(
            `行业估值加载失败：${e instanceof Error ? e.message : "unknown error"}`
          );
        }
      } finally {
        if (!cancelled) setIndustryValuationLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, code, variant, msg]);

  /** 公告 Tab：首屏拉第 1 页；更多数据靠滚动加载 */
  useEffect(() => {
    if (!open) return;
    if (!code) return;
    if (variant === "klineOnly") return;
    if (bottomTab !== "announcement") return;

    let cancelled = false;
    setAnnouncementLoading(true);
    setAnnouncementRecords([]);
    setAnnouncementTotal(0);
    setAnnouncementPageLoaded(0);
    (async () => {
      try {
        const data = await getStockAnnouncementsPage({
          code,
          current: 1,
          size: ANNOUNCEMENT_PAGE_SIZE,
        });
        if (cancelled) return;
        setAnnouncementRecords(data.records);
        setAnnouncementTotal(data.total);
        setAnnouncementPageLoaded(1);
      } catch (e) {
        if (!cancelled) {
          setAnnouncementRecords([]);
          msg.error(
            `公告列表加载失败：${e instanceof Error ? e.message : "unknown error"}`
          );
        }
      } finally {
        if (!cancelled) setAnnouncementLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, code, variant, bottomTab, msg]);

  useEffect(() => {
    // 切换股票时，默认回到日K
    if (open) setIntervalType("D");
  }, [open, code]);

  useEffect(() => {
    if (open) setBottomTab(initialBottomTab ?? "finance");
  }, [open, code, initialBottomTab]);

  useEffect(() => {
    // 切换股票时，默认时间范围（最近 12 个月）
    if (!open) return;
    setRange([
      dayjs().subtract(DEFAULT_RANGE_MONTHS, "month").startOf("day"),
      dayjs().endOf("day"),
    ]);
  }, [open, code]);

  useEffect(() => {
    if (!open) {
      setDetailOpen(false);
      setDetail(null);
      setDetailLoading(false);
      setValuation(null);
      setValuationLoading(false);
      setIndustryValuation(null);
      setIndustryValuationLoading(false);
      setAnnouncementRecords([]);
      setAnnouncementTotal(0);
      setAnnouncementPageLoaded(0);
    }
  }, [open]);

  useEffect(() => {
    setAnnouncementRecords([]);
    setAnnouncementTotal(0);
    setAnnouncementPageLoaded(0);
  }, [code]);

  const mainValuationRows = useMemo(
    () => extractMainValuationRows(valuation),
    [valuation]
  );

  const hasUnmatchedValuation =
    !!valuation &&
    Object.keys(valuation).length > 0 &&
    mainValuationRows.length === 0;

  const mainIndustryValuationRows = useMemo(
    () => extractIndustryValuationRows(industryValuation),
    [industryValuation]
  );

  const openDetailById = async (id: string) => {
    setDetailOpen(true);
    setDetail(null);
    setDetailLoading(true);
    try {
      const d = await getFinancialStatementDetail(id);
      setDetail(d);
    } catch (e) {
      msg.error(`详情加载失败：${e instanceof Error ? e.message : "unknown error"}`);
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const announcementColumns: TableColumnsType<Record<string, unknown>> = useMemo(
    () => [
      {
        title: "标题",
        key: "title",
        ellipsis: true,
        render: (_, row) =>
          pickAnnouncementStr(row, [
            "title",
            "announcementTitle",
            "noticeTitle",
            "NOTICE_TITLE",
            "artTitle",
          ]),
      },
      {
        title: "公告日期",
        key: "date",
        width: 130,
        render: (_, row) =>
          pickAnnouncementStr(row, [
            "noticeDate",
            "NOTICE_DATE",
            "publishTime",
            "announcementTime",
            "pubDate",
          ]),
      },
      {
        title: "类型",
        key: "type",
        width: 120,
        render: (_, row) =>
          pickAnnouncementStr(row, [
            "noticeType",
            "type",
            "category",
            "ANNOUNCEMENT_TYPE",
          ]),
      },
    ],
    []
  );

  const announcementHasMore = useMemo(
    () =>
      announcementTotal > 0 &&
      announcementRecords.length < announcementTotal &&
      announcementPageLoaded > 0,
    [announcementTotal, announcementRecords.length, announcementPageLoaded]
  );

  const loadMoreAnnouncements = useCallback(async () => {
    if (!code) return;
    if (announcementLoading || announcementLoadingMore) return;
    if (!announcementHasMore) return;
    if (announcementFetchLockRef.current) return;

    announcementFetchLockRef.current = true;
    setAnnouncementLoadingMore(true);
    try {
      const nextPage = announcementPageLoaded + 1;
      const data = await getStockAnnouncementsPage({
        code,
        current: nextPage,
        size: ANNOUNCEMENT_PAGE_SIZE,
      });
      setAnnouncementRecords((prev) => [...prev, ...data.records]);
      setAnnouncementPageLoaded(nextPage);
      setAnnouncementTotal(data.total);
    } catch (e) {
      msg.error(
        `加载更多公告失败：${e instanceof Error ? e.message : "unknown error"}`
      );
    } finally {
      announcementFetchLockRef.current = false;
      setAnnouncementLoadingMore(false);
    }
  }, [
    code,
    announcementLoading,
    announcementLoadingMore,
    announcementHasMore,
    announcementPageLoaded,
    msg,
  ]);

  const handleAnnouncementScroll: UIEventHandler<HTMLDivElement> = useCallback(
    (e) => {
      const el = e.currentTarget;
      const { scrollTop, scrollHeight, clientHeight } = el;
      if (scrollHeight - scrollTop - clientHeight < 100) {
        void loadMoreAnnouncements();
      }
    },
    [loadMoreAnnouncements]
  );

  const intervalOptions = useMemo(
    () =>
      [
        { label: "日K", value: "D" },
        { label: "周K", value: "W" },
        { label: "月K", value: "M" },
        { label: "年K", value: "Y" },
        { label: "1分", value: "M1" },
        { label: "5分", value: "M5" },
        { label: "15分", value: "M15" },
        { label: "30分", value: "M30" },
        { label: "60分", value: "M60" },
      ] as const,
    []
  );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="min(1200px, 96vw)"
      styles={{
        body: {
          padding: 16,
          display: "flex",
          flexDirection: "column",
          height: "100%",
          maxHeight: "calc(100vh - 48px)",
          overflow: "hidden",
        },
      }}
      title={
        <Typography.Text strong style={{ fontSize: 16 }}>
          {stock?.name ?? "—"}
        </Typography.Text>
      }
      destroyOnClose
    >
      {contextHolder}
      <Space
        orientation="vertical"
        size={12}
        style={{ width: "100%", flex: 1, minHeight: 0, overflow: "hidden" }}
      >
        {variant === "klineOnly" ? (
          <Space orientation="vertical" size={12} style={{ width: "100%" }}>
            <Card size="small" styles={{ body: { padding: 12 } }}>
              <Space wrap size={12} align="center">
                <Typography.Text type="secondary">周期</Typography.Text>
                <Segmented
                  options={intervalOptions as unknown as { label: string; value: IntervalType }[]}
                  value={intervalType}
                  onChange={(v) => setIntervalType(v as IntervalType)}
                />

                <Typography.Text type="secondary">区间</Typography.Text>
                <RangePicker
                  value={range}
                  showTime
                  format={BACKEND_TIME_FORMAT}
                  allowClear={false}
                  onChange={(v) => {
                    if (!v || !v[0] || !v[1]) return;
                    setRange([v[0], v[1]]);
                  }}
                />
              </Space>
            </Card>

            <Spin spinning={loading}>
              {code && bars.length > 0 ? (
                <KlineBarsChart
                  bars={bars}
                  height={520}
                  onReachLeftEdge={() => {
                    if (loadingRef.current) return;

                    const expand =
                      intervalType === "M1" ||
                      intervalType === "M5" ||
                      intervalType === "M15" ||
                      intervalType === "M30" ||
                      intervalType === "M60"
                        ? { amount: 7, unit: "day" as const }
                        : { amount: 6, unit: "month" as const };

                    setRange(([start, end]) => [
                      start.subtract(expand.amount, expand.unit),
                      end.subtract(expand.amount, expand.unit),
                    ]);
                  }}
                  onReachRightEdge={() => {
                    if (loadingRef.current) return;

                    const expand =
                      intervalType === "M1" ||
                      intervalType === "M5" ||
                      intervalType === "M15" ||
                      intervalType === "M30" ||
                      intervalType === "M60"
                        ? { amount: 7, unit: "day" as const }
                        : { amount: 6, unit: "month" as const };

                    const nowEnd = dayjs().endOf("day");

                    setRange(([start, end]) => {
                      const nextEnd = end.add(expand.amount, expand.unit);
                      const clampedEnd = nextEnd.isAfter(nowEnd) ? nowEnd : nextEnd;
                      const shift = clampedEnd.diff(end, "millisecond");
                      return [start.add(shift, "millisecond"), clampedEnd];
                    });
                  }}
                />
              ) : (
                <Empty description="暂无 K 线数据" />
              )}
            </Spin>
          </Space>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
              width: "100%",
              flex: 1,
              minHeight: 0,
              overflow: "hidden",
            }}
          >
            <div style={{ flexShrink: 0, width: "100%" }}>
              <Card size="small" styles={{ body: { padding: 12 } }} title="基本信息">
                <Space orientation="vertical" size={16} style={{ width: "100%" }}>
                  <div>
                    <Typography.Text strong style={{ display: "block", marginBottom: 8 }}>
                      个股估值
                    </Typography.Text>
                    {valuationLoading ? (
                      <Typography.Text type="secondary">加载中…</Typography.Text>
                    ) : mainValuationRows.length > 0 ? (
                      <Descriptions
                        bordered
                        size="small"
                        column={{ xs: 1, sm: 2, lg: 3 }}
                        items={mainValuationRows.map((row) => ({
                          key: `${row.key}-${row.label}`,
                          label: row.label,
                          children: formatValuationMainCell(row),
                        }))}
                      />
                    ) : hasUnmatchedValuation ? (
                      <Typography.Text type="secondary">
                        接口已返回数据，但未匹配到常用估值字段（PE/PB/PS 等）。
                      </Typography.Text>
                    ) : (
                      <Typography.Text type="secondary">暂无个股估值数据</Typography.Text>
                    )}
                  </div>
                  <Divider style={{ margin: 0 }} />
                  <div>
                    <Typography.Text strong style={{ display: "block", marginBottom: 8 }}>
                      所属行业估值
                    </Typography.Text>
                    {industryValuationLoading ? (
                      <Typography.Text type="secondary">加载中…</Typography.Text>
                    ) : industryValuation && mainIndustryValuationRows.length > 0 ? (
                      <Descriptions
                        bordered
                        size="small"
                        column={{ xs: 1, sm: 2, lg: 3 }}
                        items={mainIndustryValuationRows.map((row) => ({
                          key: `ind-${row.key}-${row.label}`,
                          label: row.label,
                          children: formatIndustryValuationCell(row),
                        }))}
                      />
                    ) : (
                      <Typography.Text type="secondary">暂无行业估值数据</Typography.Text>
                    )}
                  </div>
                </Space>
              </Card>
            </div>

            <div style={{ flexShrink: 0, width: "100%" }}>
              <Card size="small" styles={{ body: { padding: 12 } }}>
                <Space wrap size={12} align="center">
                  <Typography.Text type="secondary">周期</Typography.Text>
                  <Segmented
                    options={intervalOptions as unknown as { label: string; value: IntervalType }[]}
                    value={intervalType}
                    onChange={(v) => setIntervalType(v as IntervalType)}
                  />
                  <Typography.Text type="secondary">区间</Typography.Text>
                  <RangePicker
                    value={range}
                    showTime
                    format={BACKEND_TIME_FORMAT}
                    allowClear={false}
                    onChange={(v) => {
                      if (!v || !v[0] || !v[1]) return;
                      setRange([v[0], v[1]]);
                    }}
                  />
                </Space>
              </Card>
              <Spin spinning={loading}>
                {code && bars.length > 0 ? (
                  <KlineBarsChart
                    bars={bars}
                    height={380}
                    onReachLeftEdge={() => {
                      if (loadingRef.current) return;
                      const expand =
                        intervalType === "M1" ||
                        intervalType === "M5" ||
                        intervalType === "M15" ||
                        intervalType === "M30" ||
                        intervalType === "M60"
                          ? { amount: 7, unit: "day" as const }
                          : { amount: 6, unit: "month" as const };
                      setRange(([start, end]) => [
                        start.subtract(expand.amount, expand.unit),
                        end.subtract(expand.amount, expand.unit),
                      ]);
                    }}
                    onReachRightEdge={() => {
                      if (loadingRef.current) return;
                      const expand =
                        intervalType === "M1" ||
                        intervalType === "M5" ||
                        intervalType === "M15" ||
                        intervalType === "M30" ||
                        intervalType === "M60"
                          ? { amount: 7, unit: "day" as const }
                          : { amount: 6, unit: "month" as const };
                      const nowEnd = dayjs().endOf("day");
                      setRange(([start, end]) => {
                        const nextEnd = end.add(expand.amount, expand.unit);
                        const clampedEnd = nextEnd.isAfter(nowEnd) ? nowEnd : nextEnd;
                        const shift = clampedEnd.diff(end, "millisecond");
                        return [start.add(shift, "millisecond"), clampedEnd];
                      });
                    }}
                  />
                ) : (
                  <Empty description="暂无 K 线数据" />
                )}
              </Spin>
            </div>

            <Tabs
              activeKey={bottomTab}
              onChange={(k) => setBottomTab(k as StockDrawerBottomTab)}
              destroyOnHidden={false}
              style={{ flex: 1, minHeight: 0 }}
              items={[
                {
                  key: "finance",
                  label: "财务",
                  children: (
                    <div
                      style={{
                        overflow: "auto",
                        maxHeight: "min(58vh, 620px)",
                        paddingRight: 4,
                      }}
                    >
                  <Space orientation="vertical" size={12} style={{ width: "100%" }}>
                    <Card size="small" styles={{ body: { padding: 12 } }} title="财务">
                      <Space orientation="vertical" size={12} style={{ width: "100%" }}>
                        <NetProfitYoYBar incomeStatements={incomeStatementsForYoYChart} />

                        <Space wrap size={12} align="center">
                          <Typography.Text type="secondary">报告期</Typography.Text>
                          <Select
                            loading={reportDatesLoading}
                            value={pickedStatements.reportDate === "—" ? undefined : pickedStatements.reportDate}
                            placeholder={
                              reportDatesLoading
                                ? "加载中…"
                                : effectiveReportDates.length
                                  ? "选择报告期"
                                  : "暂无报告期"
                            }
                            style={{ minWidth: 180 }}
                            options={effectiveReportDates.map((d) => ({
                              value: d,
                              label: d,
                            }))}
                            onChange={(v) => setFinancialReportDate(v)}
                            allowClear={effectiveReportDates.length > 0}
                          />
                          {!reportDatesLoading &&
                          reportDates.length === 0 &&
                          statementDerivedReportDates.length > 0 ? (
                            <Typography.Text type="secondary">
                              （报告期接口为空，已根据已加载财报列出可选日期）
                            </Typography.Text>
                          ) : null}
                          {!reportDatesLoading &&
                          reportDates.length === 0 &&
                          statementDerivedReportDates.length === 0 ? (
                            <Typography.Text type="secondary">
                              （暂无报告期数据）
                            </Typography.Text>
                          ) : null}
                          <Typography.Text type="secondary">
                            当前：{pickedStatements.reportDate}
                          </Typography.Text>
                          {stockDetailLoading ? (
                            <Typography.Text type="secondary">（读取最新报告期…）</Typography.Text>
                          ) : latestReportDate ? (
                            <Typography.Text type="secondary">
                              最新：{latestReportDate}
                            </Typography.Text>
                          ) : null}
                        </Space>

                        <Card
                          size="small"
                          styles={{ body: { padding: 12 } }}
                          title="利润表（INCOME）摘要"
                          extra={
                            pickedStatements.income.s?.id ? (
                              <Button
                                type="link"
                                onClick={() => openDetailById(pickedStatements.income.s!.id)}
                              >
                                查看详情
                              </Button>
                            ) : null
                          }
                        >
                          <Spin spinning={fsLoading}>
                            {pickedStatements.income.s && pickedStatements.income.json ? (
                          <Space orientation="vertical" size={12} style={{ width: "100%" }}>
                            <Descriptions
                              size="small"
                              bordered
                              column={3}
                              items={[
                                {
                                  key: "reportDate",
                                  label: "报告期",
                                  children: String(pickedStatements.income.s.reportDate ?? "—"),
                                },
                                {
                                  key: "noticeDate",
                                  label: "公告日",
                                  children: String(
                                    (pickedStatements.income.json["NOTICE_DATE"] as string | undefined) ??
                                      "—"
                                  ),
                                },
                                {
                                  key: "industry",
                                  label: "行业",
                                  children: String(
                                    (pickedStatements.income.json["INDUSTRY_NAME"] as string | undefined) ??
                                      "—"
                                  ),
                                },
                              ]}
                            />

                            <Row gutter={[12, 12]}>
                              <Col xs={24} sm={12} xl={8}>
                                <Card size="small" title="营业收入" styles={{ body: { padding: 12 } }}>
                                  <Statistic
                                    value={formatMoneyYi(
                                      pickJsonRevenueAmount(pickedStatements.income.json)
                                    )}
                                  />
                                  {(() => {
                                    const rn = jsonRevenueSourceNote(pickedStatements.income.json);
                                    return rn ? (
                                      <Typography.Paragraph
                                        type="secondary"
                                        style={{ marginBottom: 8, fontSize: 12 }}
                                      >
                                        {rn}
                                      </Typography.Paragraph>
                                    ) : null;
                                  })()}
                                  <Typography.Text type="secondary">
                                    披露变动：{formatPercent(
                                      pickJsonRevenueYoY(pickedStatements.income.json)
                                    )}
                                  </Typography.Text>
                                  {(() => {
                                    const j = pickedStatements.income.json;
                                    const { prevJson, yoyJson } = periodJsonBridge.INCOME;
                                    const cur = pickJsonRevenueAmountNumber(j);
                                    const pv = prevJson ? pickJsonRevenueAmountNumber(prevJson) : undefined;
                                    const yv = yoyJson ? pickJsonRevenueAmountNumber(yoyJson) : undefined;
                                    const { mom, yoy } = formatMomYoyPct(cur, pv, yv);
                                    return <FsMomYoyHint mom={mom} yoy={yoy} />;
                                  })()}
                                </Card>
                              </Col>
                              <Col xs={24} sm={12} xl={8}>
                                <Card size="small" title="营业利润" styles={{ body: { padding: 12 } }}>
                                  <Statistic
                                    value={formatMoneyYi(pickedStatements.income.json["OPERATE_PROFIT"])}
                                  />
                                  <Typography.Text type="secondary">
                                    披露变动：{formatPercent(
                                      pickedStatements.income.json["OPERATE_PROFIT_RATIO"]
                                    )}
                                  </Typography.Text>
                                  {(() => {
                                    const j = pickedStatements.income.json;
                                    const { prevJson, yoyJson } = periodJsonBridge.INCOME;
                                    const cur = pickJsonNumber(j, "OPERATE_PROFIT");
                                    const pv = prevJson ? pickJsonNumber(prevJson, "OPERATE_PROFIT") : undefined;
                                    const yv = yoyJson ? pickJsonNumber(yoyJson, "OPERATE_PROFIT") : undefined;
                                    const { mom, yoy } = formatMomYoyPct(cur, pv, yv);
                                    return <FsMomYoyHint mom={mom} yoy={yoy} />;
                                  })()}
                                </Card>
                              </Col>
                              <Col xs={24} sm={12} xl={8}>
                                <Card size="small" title="归母净利润" styles={{ body: { padding: 12 } }}>
                                  <Statistic
                                    value={formatMoneyYi(pickedStatements.income.json["PARENT_NETPROFIT"])}
                                  />
                                  <Typography.Text type="secondary">
                                    披露变动：{formatPercent(
                                      pickedStatements.income.json["PARENT_NETPROFIT_RATIO"]
                                    )}
                                  </Typography.Text>
                                  {(() => {
                                    const j = pickedStatements.income.json;
                                    const { prevJson, yoyJson } = periodJsonBridge.INCOME;
                                    const cur = pickJsonNumber(j, "PARENT_NETPROFIT");
                                    const pv = prevJson ? pickJsonNumber(prevJson, "PARENT_NETPROFIT") : undefined;
                                    const yv = yoyJson ? pickJsonNumber(yoyJson, "PARENT_NETPROFIT") : undefined;
                                    const { mom, yoy } = formatMomYoyPct(cur, pv, yv);
                                    return <FsMomYoyHint mom={mom} yoy={yoy} />;
                                  })()}
                                </Card>
                              </Col>
                            </Row>
                          </Space>
                            ) : (
                              <Empty description="暂无利润表（INCOME）数据" />
                            )}
                          </Spin>
                        </Card>

                        <Card
                          size="small"
                          styles={{ body: { padding: 12 } }}
                          title="现金流量表（CASHFLOW）摘要"
                          extra={
                            pickedStatements.cashflow.s?.id ? (
                              <Button
                                type="link"
                                onClick={() => openDetailById(pickedStatements.cashflow.s!.id)}
                              >
                                查看详情
                              </Button>
                            ) : null
                          }
                        >
                          <Spin spinning={fsLoading}>
                            {pickedStatements.cashflow.s && pickedStatements.cashflow.json ? (
                              <Space orientation="vertical" size={12} style={{ width: "100%" }}>
                                <Descriptions
                                  size="small"
                                  bordered
                                  column={3}
                                  items={[
                                    {
                                      key: "reportDate",
                                      label: "报告期",
                                      children: String(pickedStatements.cashflow.s.reportDate ?? "—"),
                                    },
                                    {
                                      key: "noticeDate",
                                      label: "公告日",
                                      children: String(
                                        (pickedStatements.cashflow.json["NOTICE_DATE"] as string | undefined) ??
                                          "—"
                                      ),
                                    },
                                    {
                                      key: "industry",
                                      label: "行业",
                                      children: String(
                                        (pickedStatements.cashflow.json["INDUSTRY_NAME"] as string | undefined) ??
                                          "—"
                                      ),
                                    },
                                  ]}
                                />

                                <Row gutter={[12, 12]}>
                                  <Col xs={24} sm={12} xl={8}>
                                    <Card
                                      size="small"
                                      title="经营活动净现金流"
                                      styles={{ body: { padding: 12 } }}
                                    >
                                      <Statistic
                                        value={formatMoneyYi(
                                          pickedStatements.cashflow.json["NETCASH_OPERATE"]
                                        )}
                                      />
                                      <Typography.Text type="secondary">
                                        披露变动：
                                        {formatPercent(
                                          pickedStatements.cashflow.json["NETCASH_OPERATE_RATIO"]
                                        )}
                                      </Typography.Text>
                                      {(() => {
                                        const j = pickedStatements.cashflow.json;
                                        const { prevJson, yoyJson } = periodJsonBridge.CASHFLOW;
                                        const cur = pickJsonNumber(j, "NETCASH_OPERATE");
                                        const pv = prevJson ? pickJsonNumber(prevJson, "NETCASH_OPERATE") : undefined;
                                        const yv = yoyJson ? pickJsonNumber(yoyJson, "NETCASH_OPERATE") : undefined;
                                        const { mom, yoy } = formatMomYoyPct(cur, pv, yv);
                                        return <FsMomYoyHint mom={mom} yoy={yoy} />;
                                      })()}
                                    </Card>
                                  </Col>
                                  <Col xs={24} sm={12} xl={8}>
                                    <Card
                                      size="small"
                                      title="投资活动净现金流"
                                      styles={{ body: { padding: 12 } }}
                                    >
                                      <Statistic
                                        value={formatMoneyYi(
                                          pickedStatements.cashflow.json["NETCASH_INVEST"]
                                        )}
                                      />
                                      <Typography.Text type="secondary">
                                        披露变动：
                                        {formatPercent(
                                          pickedStatements.cashflow.json["NETCASH_INVEST_RATIO"]
                                        )}
                                      </Typography.Text>
                                      {(() => {
                                        const j = pickedStatements.cashflow.json;
                                        const { prevJson, yoyJson } = periodJsonBridge.CASHFLOW;
                                        const cur = pickJsonNumber(j, "NETCASH_INVEST");
                                        const pv = prevJson ? pickJsonNumber(prevJson, "NETCASH_INVEST") : undefined;
                                        const yv = yoyJson ? pickJsonNumber(yoyJson, "NETCASH_INVEST") : undefined;
                                        const { mom, yoy } = formatMomYoyPct(cur, pv, yv);
                                        return <FsMomYoyHint mom={mom} yoy={yoy} />;
                                      })()}
                                    </Card>
                                  </Col>
                                  <Col xs={24} sm={12} xl={8}>
                                    <Card
                                      size="small"
                                      title="现金净增加额"
                                      styles={{ body: { padding: 12 } }}
                                    >
                                      <Statistic
                                        value={formatMoneyYi(pickedStatements.cashflow.json["CCE_ADD"])}
                                      />
                                      <Typography.Text type="secondary">
                                        披露变动：
                                        {formatPercent(pickedStatements.cashflow.json["CCE_ADD_RATIO"])}
                                      </Typography.Text>
                                      {(() => {
                                        const j = pickedStatements.cashflow.json;
                                        const { prevJson, yoyJson } = periodJsonBridge.CASHFLOW;
                                        const cur = pickJsonNumber(j, "CCE_ADD");
                                        const pv = prevJson ? pickJsonNumber(prevJson, "CCE_ADD") : undefined;
                                        const yv = yoyJson ? pickJsonNumber(yoyJson, "CCE_ADD") : undefined;
                                        const { mom, yoy } = formatMomYoyPct(cur, pv, yv);
                                        return <FsMomYoyHint mom={mom} yoy={yoy} />;
                                      })()}
                                    </Card>
                                  </Col>
                                </Row>
                              </Space>
                            ) : (
                              <Empty description="暂无现金流量表（CASHFLOW）数据" />
                            )}
                          </Spin>
                        </Card>

                        <Card
                          size="small"
                          styles={{ body: { padding: 12 } }}
                          title="资产负债表（BALANCE）摘要"
                          extra={
                            pickedStatements.balance.s?.id ? (
                              <Button
                                type="link"
                                onClick={() => openDetailById(pickedStatements.balance.s!.id)}
                              >
                                查看详情
                              </Button>
                            ) : null
                          }
                        >
                          <Spin spinning={fsLoading}>
                            {pickedStatements.balance.s && pickedStatements.balance.json ? (
                              <Space orientation="vertical" size={12} style={{ width: "100%" }}>
                                <Descriptions
                                  size="small"
                                  bordered
                                  column={3}
                                  items={[
                                    {
                                      key: "reportDate",
                                      label: "报告期",
                                      children: String(pickedStatements.balance.s.reportDate ?? "—"),
                                    },
                                    {
                                      key: "noticeDate",
                                      label: "公告日",
                                      children: String(
                                        (pickedStatements.balance.json["NOTICE_DATE"] as string | undefined) ??
                                          "—"
                                      ),
                                    },
                                    {
                                      key: "industry",
                                      label: "行业",
                                      children: String(
                                        (pickedStatements.balance.json["INDUSTRY_NAME"] as string | undefined) ??
                                          "—"
                                      ),
                                    },
                                  ]}
                                />

                                <Row gutter={[12, 12]}>
                                  <Col xs={24} sm={12} xl={8}>
                                    <Card size="small" title="总资产" styles={{ body: { padding: 12 } }}>
                                      <Statistic
                                        value={formatMoneyYi(pickedStatements.balance.json["TOTAL_ASSETS"])}
                                      />
                                      <Typography.Text type="secondary">
                                        披露变动：
                                        {formatPercent(
                                          pickedStatements.balance.json["TOTAL_ASSETS_RATIO"]
                                        )}
                                      </Typography.Text>
                                      {(() => {
                                        const j = pickedStatements.balance.json;
                                        const { prevJson, yoyJson } = periodJsonBridge.BALANCE;
                                        const cur = pickJsonNumber(j, "TOTAL_ASSETS");
                                        const pv = prevJson ? pickJsonNumber(prevJson, "TOTAL_ASSETS") : undefined;
                                        const yv = yoyJson ? pickJsonNumber(yoyJson, "TOTAL_ASSETS") : undefined;
                                        const { mom, yoy } = formatMomYoyPct(cur, pv, yv);
                                        return <FsMomYoyHint mom={mom} yoy={yoy} />;
                                      })()}
                                    </Card>
                                  </Col>
                                  <Col xs={24} sm={12} xl={8}>
                                    <Card size="small" title="总负债" styles={{ body: { padding: 12 } }}>
                                      <Statistic
                                        value={formatMoneyYi(
                                          pickedStatements.balance.json["TOTAL_LIABILITIES"]
                                        )}
                                      />
                                      <Typography.Text type="secondary">
                                        披露变动：
                                        {formatPercent(
                                          pickedStatements.balance.json["TOTAL_LIAB_RATIO"]
                                        )}
                                      </Typography.Text>
                                      {(() => {
                                        const j = pickedStatements.balance.json;
                                        const { prevJson, yoyJson } = periodJsonBridge.BALANCE;
                                        const cur = pickJsonNumber(j, "TOTAL_LIABILITIES");
                                        const pv = prevJson ? pickJsonNumber(prevJson, "TOTAL_LIABILITIES") : undefined;
                                        const yv = yoyJson ? pickJsonNumber(yoyJson, "TOTAL_LIABILITIES") : undefined;
                                        const { mom, yoy } = formatMomYoyPct(cur, pv, yv);
                                        return <FsMomYoyHint mom={mom} yoy={yoy} />;
                                      })()}
                                    </Card>
                                  </Col>
                                  <Col xs={24} sm={12} xl={8}>
                                    <Card
                                      size="small"
                                      title="股东权益合计"
                                      styles={{ body: { padding: 12 } }}
                                    >
                                      <Statistic
                                        value={formatMoneyYi(pickedStatements.balance.json["TOTAL_EQUITY"])}
                                      />
                                      <Typography.Text type="secondary">
                                        披露变动：
                                        {formatPercent(
                                          pickedStatements.balance.json["TOTAL_EQUITY_RATIO"]
                                        )}
                                      </Typography.Text>
                                      {(() => {
                                        const j = pickedStatements.balance.json;
                                        const { prevJson, yoyJson } = periodJsonBridge.BALANCE;
                                        const cur = pickJsonNumber(j, "TOTAL_EQUITY");
                                        const pv = prevJson ? pickJsonNumber(prevJson, "TOTAL_EQUITY") : undefined;
                                        const yv = yoyJson ? pickJsonNumber(yoyJson, "TOTAL_EQUITY") : undefined;
                                        const { mom, yoy } = formatMomYoyPct(cur, pv, yv);
                                        return <FsMomYoyHint mom={mom} yoy={yoy} />;
                                      })()}
                                    </Card>
                                  </Col>
                                </Row>

                                <Row gutter={[12, 12]}>
                                  <Col xs={24} sm={12} xl={8}>
                                    <Card size="small" title="资产负债率" styles={{ body: { padding: 12 } }}>
                                      <Statistic
                                        value={formatBalanceSheetRatioFromJson(
                                          pickedStatements.balance.json,
                                          "DEBT_ASSET_RATIO"
                                        )}
                                      />
                                      {(() => {
                                        const j = pickedStatements.balance.json;
                                        const { prevJson, yoyJson } = periodJsonBridge.BALANCE;
                                        const cur = pickJsonNumber(j, "DEBT_ASSET_RATIO");
                                        const pv = prevJson ? pickJsonNumber(prevJson, "DEBT_ASSET_RATIO") : undefined;
                                        const yv = yoyJson ? pickJsonNumber(yoyJson, "DEBT_ASSET_RATIO") : undefined;
                                        const { mom, yoy } = formatMomYoyPct(cur, pv, yv);
                                        return <FsMomYoyHint mom={mom} yoy={yoy} />;
                                      })()}
                                    </Card>
                                  </Col>
                                  <Col xs={24} sm={12} xl={8}>
                                    <Card size="small" title="流动比率" styles={{ body: { padding: 12 } }}>
                                      <Statistic
                                        value={formatBalanceSheetRatioFromJson(
                                          pickedStatements.balance.json,
                                          "CURRENT_RATIO"
                                        )}
                                      />
                                      {(() => {
                                        const j = pickedStatements.balance.json;
                                        const { prevJson, yoyJson } = periodJsonBridge.BALANCE;
                                        const cur = pickJsonNumber(j, "CURRENT_RATIO");
                                        const pv = prevJson ? pickJsonNumber(prevJson, "CURRENT_RATIO") : undefined;
                                        const yv = yoyJson ? pickJsonNumber(yoyJson, "CURRENT_RATIO") : undefined;
                                        const { mom, yoy } = formatMomYoyPct(cur, pv, yv);
                                        return <FsMomYoyHint mom={mom} yoy={yoy} />;
                                      })()}
                                    </Card>
                                  </Col>
                                  <Col xs={24} sm={12} xl={8}>
                                    <Card size="small" title="货币资金" styles={{ body: { padding: 12 } }}>
                                      <Statistic
                                        value={formatMoneyYi(
                                          pickedStatements.balance.json["MONETARYFUNDS"]
                                        )}
                                      />
                                      <Typography.Text type="secondary">
                                        披露变动：
                                        {formatPercent(
                                          pickedStatements.balance.json["MONETARYFUNDS_RATIO"]
                                        )}
                                      </Typography.Text>
                                      {(() => {
                                        const j = pickedStatements.balance.json;
                                        const { prevJson, yoyJson } = periodJsonBridge.BALANCE;
                                        const cur = pickJsonNumber(j, "MONETARYFUNDS");
                                        const pv = prevJson ? pickJsonNumber(prevJson, "MONETARYFUNDS") : undefined;
                                        const yv = yoyJson ? pickJsonNumber(yoyJson, "MONETARYFUNDS") : undefined;
                                        const { mom, yoy } = formatMomYoyPct(cur, pv, yv);
                                        return <FsMomYoyHint mom={mom} yoy={yoy} />;
                                      })()}
                                    </Card>
                                  </Col>
                                </Row>
                              </Space>
                            ) : (
                              <Empty description="暂无资产负债表（BALANCE）数据" />
                            )}
                          </Spin>
                        </Card>
                      </Space>
                    </Card>
                  </Space>
                    </div>
                  ),
                },
                {
                  key: "announcement",
                  label: "公告",
                  children: (
                    <div
                      onScroll={handleAnnouncementScroll}
                      style={{
                        overflow: "auto",
                        maxHeight: "min(58vh, 620px)",
                        paddingRight: 4,
                      }}
                    >
                      <Spin spinning={announcementLoading}>
                        <Table<Record<string, unknown>>
                          size="small"
                          pagination={false}
                          rowKey={(_, i) => String(i)}
                          columns={announcementColumns}
                          dataSource={announcementRecords}
                          locale={{ emptyText: "暂无公告" }}
                        />
                      </Spin>
                      {!announcementLoading &&
                      announcementHasMore &&
                      announcementRecords.length > 0 ? (
                        <Typography.Paragraph
                          type="secondary"
                          style={{ textAlign: "center", padding: "4px 0 0", marginBottom: 0, fontSize: 12 }}
                        >
                          滑动到底部加载更多（已加载 {announcementRecords.length} / {announcementTotal}）
                        </Typography.Paragraph>
                      ) : null}
                      {!announcementLoading && announcementLoadingMore ? (
                        <Typography.Paragraph
                          type="secondary"
                          style={{ textAlign: "center", padding: "8px 0", marginBottom: 0 }}
                        >
                          加载中…
                        </Typography.Paragraph>
                      ) : null}
                      {!announcementLoading &&
                      !announcementLoadingMore &&
                      announcementRecords.length > 0 &&
                      !announcementHasMore &&
                      announcementTotal > 0 ? (
                        <Typography.Paragraph
                          type="secondary"
                          style={{ textAlign: "center", padding: "8px 0", marginBottom: 0 }}
                        >
                          已加载全部 {announcementTotal} 条
                        </Typography.Paragraph>
                      ) : null}
                    </div>
                  ),
                },
                {
                  key: "traderDecision",
                  label: "交易决策",
                  children: (
                    <div
                      style={{
                        overflow: "auto",
                        maxHeight: "min(58vh, 620px)",
                        paddingRight: 4,
                      }}
                    >
                      {code ? (
                        <StockTraderDecisionsPanel key={code} code={code} />
                      ) : (
                        <Empty description="暂无证券代码" />
                      )}
                    </div>
                  ),
                },
              ]}
            />
          </div>
        )}
      </Space>

      <Modal
        title={
          <Space orientation="vertical" size={4} style={{ width: "100%" }}>
            <Typography.Text strong style={{ fontSize: 16 }}>
              {detailLoading && !detail
                ? "报表详情"
                : detail?.reportTypeDesc?.trim()
                  ? `${detail.reportTypeDesc}详情`
                  : "报表详情"}
            </Typography.Text>
            {detail ? (
              <Typography.Text type="secondary" style={{ fontSize: 13, fontWeight: "normal" }}>
                {(stock?.name ? `${stock.name} · ` : "")}
                报告期 {String(detail.reportDate ?? "—").slice(0, 10)}
                {detail.symbol ? ` · ${detail.symbol}` : ""}
              </Typography.Text>
            ) : null}
          </Space>
        }
        open={detailOpen}
        onCancel={() => {
          setDetailOpen(false);
          setDetail(null);
        }}
        footer={
          <Button type="primary" onClick={() => setDetailOpen(false)}>
            关闭
          </Button>
        }
        width="min(960px, 94vw)"
        centered
        zIndex={1200}
        getContainer={() => document.body}
        mask={{ closable: true }}
        keyboard
        destroyOnHidden
        styles={{
          body: {
            maxHeight: "calc(100vh - 200px)",
            overflowY: "auto",
            paddingTop: 8,
          },
        }}
      >
        <Spin spinning={detailLoading} tip="加载详情中…">
          {detail ? (
            <Space orientation="vertical" size={12} style={{ width: "100%" }}>
              {renderDetailHumanReadable(detail, detailJson.parsed)}
              <Collapse
                items={[
                  {
                    key: "raw",
                    label: "原始数据（JSON）",
                    children: (
                      <Typography.Paragraph
                        style={{
                          whiteSpace: "pre-wrap",
                          fontFamily:
                            "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
                          fontSize: 12,
                          maxHeight: 360,
                          overflow: "auto",
                        }}
                        copyable
                      >
                        {detailPrettyJson || "—"}
                      </Typography.Paragraph>
                    ),
                  },
                ]}
              />
            </Space>
          ) : detailLoading ? (
            <div style={{ minHeight: 200 }} />
          ) : (
            <Empty description="暂无详情数据" />
          )}
        </Spin>
      </Modal>
    </Drawer>
  );
}

