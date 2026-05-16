import { buildProxyHeaders } from "@/lib/proxyHeaders";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;

  const backendBaseUrl = process.env.BACKEND_BASE_URL ?? "http://localhost:8082";
  const upstream = new URL(
    `${backendBaseUrl.replace(/\/$/, "")}/quant-ai/api/trader-decisions/${encodeURIComponent(id)}/pdf/export`
  );

  const res = await fetch(upstream, {
    method: "GET",
    headers: {
      ...buildProxyHeaders(),
      accept: "application/pdf",
    },
    cache: "no-store",
  });

  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "");
    return new Response(text || `upstream ${res.status}`, { status: res.status || 502 });
  }

  const contentType = res.headers.get("content-type") ?? "application/pdf";
  const disposition =
    res.headers.get("content-disposition") ?? `attachment; filename="trader-decision-${encodeURIComponent(id)}.pdf"`;

  return new Response(res.body, {
    status: res.status,
    headers: {
      "content-type": contentType,
      "content-disposition": disposition,
      "cache-control": "no-store",
    },
  });
}

