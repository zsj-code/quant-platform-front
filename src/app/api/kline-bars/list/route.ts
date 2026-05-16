import { NextResponse } from "next/server";
import { buildProxyHeaders } from "@/lib/proxyHeaders";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code") ?? "";
  const intervalType = url.searchParams.get("intervalType") ?? "D";
  const startTime = url.searchParams.get("startTime") ?? "";
  const endTime = url.searchParams.get("endTime") ?? "";

  const backendBaseUrl = process.env.BACKEND_BASE_URL ?? "http://localhost:8082";
  const backendUrl = new URL(`${backendBaseUrl}/quant-ai/api/kline-bars/list`);
  backendUrl.searchParams.set("code", code);
  backendUrl.searchParams.set("intervalType", intervalType);
  if (startTime) backendUrl.searchParams.set("startTime", startTime);
  if (endTime) backendUrl.searchParams.set("endTime", endTime);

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

