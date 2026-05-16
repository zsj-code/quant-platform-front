import { NextResponse } from "next/server";
import { buildProxyHeaders } from "@/lib/proxyHeaders";

const DEFAULT_INITIAL_CASH = "100000";
const DEFAULT_COMMISSION_RATE = "0.00025";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code") ?? "";
  const startDate = url.searchParams.get("startDate") ?? "";
  const endDate = url.searchParams.get("endDate") ?? "";
  const initialCash =
    url.searchParams.get("initialCash") ?? DEFAULT_INITIAL_CASH;
  const commissionRate =
    url.searchParams.get("commissionRate") ?? DEFAULT_COMMISSION_RATE;

  const backendBaseUrl = process.env.BACKEND_BASE_URL ?? "http://localhost:8082";
  const backendUrl = new URL(
    `${backendBaseUrl}/quant-ai/api/backtest/daily-rule`
  );
  backendUrl.searchParams.set("code", code);
  backendUrl.searchParams.set("startDate", startDate);
  backendUrl.searchParams.set("endDate", endDate);
  backendUrl.searchParams.set("initialCash", initialCash);
  backendUrl.searchParams.set("commissionRate", commissionRate);

  const res = await fetch(backendUrl, {
    method: "GET",
    headers: buildProxyHeaders(),
    cache: "no-store",
  });

  const text = await res.text();
  return new NextResponse(text, {
    status: res.status,
    headers: {
      "content-type": res.headers.get("content-type") ?? "application/json",
    },
  });
}
