"use client";

import { fetchApiData } from "@/lib/api";

export type HealthData = {
  app: string;
  time: string;
  status: "UP" | "DOWN" | string;
  db?: "UP" | "DOWN" | string;
};

export async function getHealth(params?: { checkDb?: boolean }) {
  const qs = new URLSearchParams({
    checkDb: String(params?.checkDb ?? true),
  });
  return await fetchApiData<HealthData>(`/api/health?${qs.toString()}`, {
    cache: "no-store",
  });
}

