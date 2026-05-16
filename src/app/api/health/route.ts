import { NextResponse } from "next/server";
import { buildProxyHeaders } from "@/lib/proxyHeaders";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const checkDb = url.searchParams.get("checkDb") ?? "true";

  const backendBaseUrl = process.env.BACKEND_BASE_URL ?? "http://localhost:8082";
  const backendUrl = new URL(`${backendBaseUrl}/quant-ai/api/health`);
  backendUrl.searchParams.set("checkDb", checkDb);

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

