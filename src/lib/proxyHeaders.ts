export function buildProxyHeaders(extra?: HeadersInit): HeadersInit {
  const cookie =
    process.env.UPSTREAM_COOKIE ??
    process.env.EASTMONEY_COOKIE ??
    process.env.EAST_MONEY_COOKIE ??
    "";

  const base: Record<string, string> = {
    accept: "application/json",
  };

  if (cookie.trim()) {
    base.cookie = cookie.trim();
  }

  return {
    ...base,
    ...(extra ?? {}),
  };
}

