"use client";

import { fetchApiData } from "@/lib/api";
import type { PageResult } from "@/lib/types";
import type { TraderDecisionPageRecord } from "./types";

export async function getTraderDecisionsPage(params: {
  code: string;
  current?: number;
  size?: number;
}) {
  const qs = new URLSearchParams();
  qs.set("code", params.code.trim());
  qs.set("current", String(params.current ?? 1));
  qs.set("size", String(params.size ?? 20));
  return await fetchApiData<PageResult<TraderDecisionPageRecord>>(
    `/api/trader-decisions/page?${qs.toString()}`,
    { cache: "no-store" }
  );
}

/** 相对本站路径，供新窗口打开或 <a href> */
export function traderDecisionPdfPreviewPath(id: string) {
  return `/api/trader-decisions/${encodeURIComponent(id)}/pdf/preview`;
}

export function traderDecisionPdfExportPath(id: string) {
  return `/api/trader-decisions/${encodeURIComponent(id)}/pdf/export`;
}
