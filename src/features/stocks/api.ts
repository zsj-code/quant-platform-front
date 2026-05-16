"use client";

import { fetchApiData } from "@/lib/api";
import type {
  PageResult,
  Stock,
  StockIndustryValuation,
  StockValuationSnapshot,
} from "@/lib/types";

export type StockDetail = Stock & {
  latestReportDate?: string; // LocalDate: yyyy-MM-dd
};

export type StocksPageParams = {
  keyword: string;
  current: number;
  size: number;
};

export async function getStocksPage(params: StocksPageParams) {
  const qs = new URLSearchParams({
    keyword: params.keyword,
    current: String(params.current),
    size: String(params.size),
  });
  return await fetchApiData<PageResult<Stock>>(`/api/stocks/page?${qs.toString()}`, {
    cache: "no-store",
  });
}

export async function getStockDetail(id: string) {
  return await fetchApiData<StockDetail>(`/api/stocks/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });
}

export async function getStockValuationSnapshotBySecCode(secCode: string) {
  const qs = new URLSearchParams({ secCode });
  return await fetchApiData<StockValuationSnapshot | null>(
    `/api/stock-valuation-snapshots/by-sec-code?${qs.toString()}`,
    { cache: "no-store" }
  );
}

export async function getStockIndustryValuationByCode(code: string) {
  const qs = new URLSearchParams({ code });
  return await fetchApiData<StockIndustryValuation | null>(
    `/api/stock-industry-valuations/by-code?${qs.toString()}`,
    { cache: "no-store" }
  );
}

export async function getStockValuationDetail(id: string) {
  return await fetchApiData<StockValuationSnapshot>(
    `/api/stock-valuation-snapshots/detail/${encodeURIComponent(id)}`,
    { cache: "no-store" }
  );
}

