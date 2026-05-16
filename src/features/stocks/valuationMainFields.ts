import type { StockIndustryValuation, StockValuationSnapshot } from "@/lib/types";

export type ValuationMainRow = { label: string; key: string; value: unknown };

/** 按顺序；每组取快照中第一个存在的字段，同一字段只展示一次 */
const MAIN_FIELD_GROUPS: { label: string; keys: string[] }[] = [
  { label: "PE(TTM)", keys: ["peTtm", "peTTM", "ttmPe", "pe_ttm", "pettm", "peDynamic"] },
  { label: "PE(静)", keys: ["peLf", "peStatic", "pe_static", "staticPe"] },
  { label: "PE", keys: ["pe"] },
  { label: "PB", keys: ["pbLf", "pbLF", "pb_lf", "pb", "lfPb"] },
  { label: "PS(TTM)", keys: ["psTtm", "psTTM", "ps_ttm", "ps"] },
  { label: "股息率", keys: ["dividendYield", "dvRatio", "dyr", "dividend_yield", "yield"] },
  { label: "总市值", keys: ["totalMv", "totalMarketValue", "mktCap", "marketCap", "total_mv"] },
];

function pickKey(
  snapshot: StockValuationSnapshot,
  candidates: string[],
  used: Set<string>
): string | null {
  const keysLower = new Map(
    Object.keys(snapshot).map((k) => [k.toLowerCase(), k] as const)
  );
  for (const cand of candidates) {
    if (cand in snapshot && !used.has(cand)) {
      const v = snapshot[cand];
      if (v !== null && v !== undefined && v !== "") return cand;
    }
    const actual = keysLower.get(cand.toLowerCase());
    if (actual !== undefined && !used.has(actual)) {
      const v = snapshot[actual];
      if (v !== null && v !== undefined && v !== "") return actual;
    }
  }
  return null;
}

export function extractMainValuationRows(
  snapshot: StockValuationSnapshot | null
): ValuationMainRow[] {
  if (!snapshot) return [];
  const used = new Set<string>();
  const rows: ValuationMainRow[] = [];
  for (const g of MAIN_FIELD_GROUPS) {
    const key = pickKey(snapshot, g.keys, used);
    if (key) {
      used.add(key);
      rows.push({ label: g.label, key, value: snapshot[key] });
    }
  }
  return rows;
}

export function formatValuationValue(v: unknown): string {
  if (v === null || v === undefined) return "—";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "—";
  if (typeof v === "boolean") return v ? "是" : "否";
  if (typeof v === "object") {
    try {
      return JSON.stringify(v);
    } catch {
      return String(v);
    }
  }
  return String(v);
}

/** 金额（元）→ 亿元展示 */
function formatYuanAsYi(v: unknown): string {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  if (!Number.isFinite(n)) return "—";
  return `${(n / 1e8).toFixed(2)} 亿`;
}

/** 所属行业估值：仅展示核心指标（名称、估值、规模） */
const INDUSTRY_FIELD_ORDER: { label: string; key: keyof StockIndustryValuation }[] = [
  { label: "行业名称", key: "industryNameFromQuote" },
  { label: "PE(TTM)", key: "boardPeTtm" },
  { label: "PB", key: "boardPb" },
  { label: "PS(TTM)", key: "boardPsTtm" },
  { label: "板块涨跌幅", key: "boardChangePct" },
  { label: "板块总市值", key: "boardTotalMarketCapYuan" },
  { label: "板块流通市值", key: "boardCircMarketCapYuan" },
];

export function extractIndustryValuationRows(
  data: StockIndustryValuation | null
): ValuationMainRow[] {
  if (!data) return [];
  return INDUSTRY_FIELD_ORDER.map(({ label, key }) => ({
    label,
    key: String(key),
    value: data[key],
  }));
}

export function formatIndustryValuationCell(row: ValuationMainRow): string {
  const { key, value } = row;
  if (value === null || value === undefined || value === "") return "—";

  if (key === "boardTotalMarketCapYuan" || key === "boardCircMarketCapYuan") {
    return formatYuanAsYi(value);
  }
  if (key === "boardChangePct") {
    const n = typeof value === "number" ? value : Number(value);
    return Number.isFinite(n) ? `${n.toFixed(2)}%` : "—";
  }
  if (key === "boardPeTtm" || key === "boardPb" || key === "boardPsTtm") {
    const n = typeof value === "number" ? value : Number(value);
    return Number.isFinite(n) ? n.toFixed(2) : "—";
  }
  return formatValuationValue(value);
}
