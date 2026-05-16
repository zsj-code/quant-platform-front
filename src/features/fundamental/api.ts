"use client";

import { fetchApiData } from "@/lib/api";
import type { FinancialStatement, PageResult } from "@/lib/types";

export async function getFinancialStatements(code: string) {
  const qs = new URLSearchParams({ code });
  return await fetchApiData<FinancialStatement[]>(
    `/api/fundamental/financial-statements?${qs.toString()}`,
    { cache: "no-store" }
  );
}

export async function getFinancialStatementDetail(id: string) {
  return await fetchApiData<FinancialStatement>(
    `/api/fundamental/financial-statements/${encodeURIComponent(id)}`,
    { cache: "no-store" }
  );
}

/** 报告期列表（用于基本面 Tab 下拉框） */
export async function getFinancialStatementReportDates(code: string) {
  return await fetchApiData<string[]>(
    `/api/fundamental/financial-statements/codes/${encodeURIComponent(code)}/report-dates`,
    { cache: "no-store" }
  );
}

/** 公告分页（字段以后端为准，前端按常见 key 展示） */
export type StockAnnouncementRow = Record<string, unknown>;

export async function getStockAnnouncementsPage(params: {
  code: string;
  current: number;
  size: number;
}) {
  const qs = new URLSearchParams({
    code: params.code,
    current: String(params.current),
    size: String(params.size),
  });
  return await fetchApiData<PageResult<StockAnnouncementRow>>(
    `/api/fundamental/stock-announcements/page?${qs.toString()}`,
    { cache: "no-store" }
  );
}

