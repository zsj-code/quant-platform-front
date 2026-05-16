"use client";

import { fetchApiData } from "@/lib/api";
import type { IntervalType, KlineBar } from "@/lib/types";

export type KlineBarsListParams = {
  code: string;
  intervalType: IntervalType;
  startTime?: string;
  endTime?: string;
};

export async function getKlineBarsList(params: KlineBarsListParams) {
  const qs = new URLSearchParams({
    code: params.code,
    intervalType: params.intervalType,
  });
  if (params.startTime) qs.set("startTime", params.startTime);
  if (params.endTime) qs.set("endTime", params.endTime);

  return await fetchApiData<KlineBar[]>(`/api/kline-bars/list?${qs.toString()}`, {
    cache: "no-store",
  });
}

