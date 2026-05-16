import { NextResponse } from "next/server";
import { buildProxyHeaders } from "@/lib/proxyHeaders";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code")?.trim();
  if (!code) {
    return NextResponse.json({ message: "缺少参数 code" }, { status: 400 });
  }

  const backendBaseUrl = process.env.BACKEND_BASE_URL ?? "http://localhost:8082";
  const upstream = new URL(
    `${backendBaseUrl.replace(/\/$/, "")}/quant-ai/api/workflow/trader-decision/stream`
  );
  upstream.searchParams.set("code", code);

  const res = await fetch(upstream, {
    method: "GET",
    headers: {
      ...buildProxyHeaders(),
      accept: "text/event-stream",
    },
    cache: "no-store",
  });

  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "");
    return new NextResponse(text || `upstream ${res.status}`, {
      status: res.status || 502,
    });
  }

  return new Response(res.body, {
    status: res.status,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
