import { NextResponse } from "next/server";
import { buildProxyHeaders } from "@/lib/proxyHeaders";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const secCode = url.searchParams.get("secCode") ?? "";

  const backendBaseUrl = process.env.BACKEND_BASE_URL ?? "http://localhost:8082";
  const backendUrl = new URL(
    `${backendBaseUrl}/quant-ai/api/stock-valuation-snapshots/by-sec-code`
  );
  backendUrl.searchParams.set("secCode", secCode);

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
