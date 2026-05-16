import { NextResponse } from "next/server";
import { buildProxyHeaders } from "@/lib/proxyHeaders";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const sessionId = url.searchParams.get("sessionId")?.trim();
  const message = url.searchParams.get("message") ?? "";
  const code = (url.searchParams.get("code") ?? url.searchParams.get("symbol") ?? "").trim();

  if (!sessionId) {
    return NextResponse.json({ message: "缺少参数 sessionId" }, { status: 400 });
  }
  if (!code) {
    return NextResponse.json({ message: "缺少参数 code" }, { status: 400 });
  }

  const backendBaseUrl = process.env.BACKEND_BASE_URL ?? "http://localhost:8082";
  const upstream = new URL(
    `${backendBaseUrl.replace(/\/$/, "")}/quant-ai/api/agent/research/chat-sse`
  );
  upstream.searchParams.set("sessionId", sessionId);
  upstream.searchParams.set("code", code);
  if (message.trim()) upstream.searchParams.set("message", message);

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

