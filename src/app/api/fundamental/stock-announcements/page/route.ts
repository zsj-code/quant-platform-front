import { NextResponse } from "next/server";
import { buildProxyHeaders } from "@/lib/proxyHeaders";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code") ?? "";
  const current = url.searchParams.get("current") ?? "1";
  const size = url.searchParams.get("size") ?? "10";

  const backendBaseUrl =
    process.env.FUNDAMENTAL_BACKEND_BASE_URL ??
    process.env.BACKEND_BASE_URL ??
    "http://localhost:8082";
  const backendUrl = new URL(
    `${backendBaseUrl}/quant-ai/api/fundamental/stock-announcements/page`
  );
  backendUrl.searchParams.set("code", code);
  backendUrl.searchParams.set("current", current);
  backendUrl.searchParams.set("size", size);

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
