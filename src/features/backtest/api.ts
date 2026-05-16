"use client";

import { fetchApiData } from "@/lib/api";

export type DailyRuleBacktestParams = {
  code: string;
  startDate: string;
  endDate: string;
  initialCash?: number;
  commissionRate?: number;
};

export async function getDailyRuleBacktest(params: DailyRuleBacktestParams) {
  const qs = new URLSearchParams();
  qs.set("code", params.code.trim());
  qs.set("startDate", params.startDate.trim());
  qs.set("endDate", params.endDate.trim());
  qs.set(
    "initialCash",
    String(params.initialCash ?? 100000)
  );
  qs.set(
    "commissionRate",
    String(params.commissionRate ?? 0.00025)
  );
  return await fetchApiData<unknown>(`/api/backtest/daily-rule?${qs}`, {
    cache: "no-store",
  });
}
