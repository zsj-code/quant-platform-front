import { NextResponse } from "next/server";
import { buildProxyHeaders } from "@/lib/proxyHeaders";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ message: "无效 JSON" }, { status: 400 });
  }

  const sessionId =
    body && typeof body === "object" && "sessionId" in body
      ? String((body as { sessionId?: unknown }).sessionId ?? "").trim()
      : "";
  if (!sessionId) {
    return NextResponse.json({ message: "缺少参数 sessionId" }, { status: 400 });
  }

  const runIdRaw =
    body && typeof body === "object" && "runId" in body
      ? (body as { runId?: unknown }).runId
      : undefined;
  const runId = typeof runIdRaw === "string" ? runIdRaw.trim() : "";

  const backendBaseUrl = process.env.BACKEND_BASE_URL ?? "http://localhost:8082";
  const upstream = `${backendBaseUrl.replace(/\/$/, "")}/quant-ai/api/agent/research/stop`;

  const payload: { sessionId: string; runId?: string } = { sessionId };
  if (runId) payload.runId = runId;

  const res = await fetch(upstream, {
    method: "POST",
    headers: {
      ...buildProxyHeaders(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const text = await res.text();
  return new NextResponse(text || null, {
    status: res.status,
    headers: {
      "content-type": res.headers.get("content-type") ?? "application/json",
    },
  });
}
