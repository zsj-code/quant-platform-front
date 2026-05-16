import { NextResponse } from "next/server";
import { buildProxyHeaders } from "@/lib/proxyHeaders";

/** 同步全量：GET /api/workflow/trader-decision?code= */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code")?.trim();
  if (!code) {
    return NextResponse.json({ message: "缺少参数 code" }, { status: 400 });
  }

  const backendBaseUrl = process.env.BACKEND_BASE_URL ?? "http://localhost:8082";
  const upstream = new URL(
    `${backendBaseUrl.replace(/\/$/, "")}/quant-ai/api/workflow/trader-decision`
  );
  upstream.searchParams.set("code", code);

  const res = await fetch(upstream, {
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
