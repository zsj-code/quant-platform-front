export type ApiResponse<T> = {
  code: number;
  message: string;
  data: T;
};

export type PageResult<T> = {
  current: number;
  size: number;
  total: number;
  records: T[];
};

export type Stock = {
  id: string;
  code: string;
  name: string;
  symbol?: string;
  /** 后端标记：DELISTED 表示退市（用于前端禁用选择等） */
  isDelisted?: string;
};

export type IntervalType =
  | "D"
  | "W"
  | "M"
  | "Q"
  | "HY"
  | "Y"
  | "M1"
  | "M5"
  | "M15"
  | "M30"
  | "M60"
  | "M120";

export type KlineBar = {
  id: string;
  symbol: string;
  intervalType: IntervalType;
  barTime: string; // ISO string
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type FinancialStatementReportType = "BALANCE" | "INCOME" | "CASHFLOW";

/** 个股估值快照（后端 /stock-valuation-snapshots/by-sec-code） */
export type StockValuationSnapshot = Record<string, unknown>;

/** 行业估值（后端 /stock-industry-valuations/by-code） */
export type StockIndustryValuation = {
  id?: string;
  symbol?: string | null;
  secCode?: string | null;
  stockName?: string | null;
  industryNameFromQuote?: string | null;
  industryBoardCode?: string | null;
  industryBoardName?: string | null;
  boardChangePct?: number | null;
  boardPeTtm?: number | null;
  boardPb?: number | null;
  boardPsTtm?: number | null;
  boardTotalMarketCapYuan?: number | null;
  boardCircMarketCapYuan?: number | null;
  fetchedAt?: string | null;
};

export type FinancialStatement = {
  id: string;
  code: string;
  symbol: string;
  reportType: FinancialStatementReportType | string;
  reportTypeDesc?: string;
  reportDate: string;
  rawJson: string;
  sourceReportName?: string;
  fetchedAt?: string;
};

