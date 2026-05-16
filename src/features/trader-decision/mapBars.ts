import type { KlineBar } from "@/lib/types";
import type { DailyBar } from "./types";

export function mapRecentDailyBarsToKline(
  bars: DailyBar[] | null | undefined,
  code: string
): KlineBar[] {
  if (!Array.isArray(bars) || bars.length === 0) return [];
  return bars.map((b, i) => {
    const rawTime = b.barTime ?? b.date ?? b.time ?? "";
    const t = String(rawTime);
    const barTime = t.includes("T") ? t : `${t.slice(0, 10)}T00:00:00`;
    return {
      id: `decision-bar-${i}`,
      symbol: code,
      intervalType: "D",
      barTime,
      open: Number(b.open),
      high: Number(b.high),
      low: Number(b.low),
      close: Number(b.close),
      volume: Number(b.volume ?? 0),
    };
  });
}
