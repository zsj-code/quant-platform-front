import { NextResponse } from "next/server";
import { buildProxyHeaders } from "@/lib/proxyHeaders";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;

  const backendBaseUrl =
    process.env.FUNDAMENTAL_BACKEND_BASE_URL ??
    process.env.BACKEND_BASE_URL ??
    "http://localhost:8082";

  const backendUrl = new URL(
    `${backendBaseUrl}/quant-ai/api/fundamental/financial-statements/codes/${encodeURIComponent(code)}/report-dates`
  );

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
