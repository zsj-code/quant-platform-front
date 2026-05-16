"use client";

import { Card, Empty, Spin } from "antd";
import * as echarts from "echarts";
import { useEffect, useId, useRef, useState } from "react";

type Point = {
  year: string;
  netProfit: number;
  yoy?: number; // percent
};

function safeParse(raw: string): Record<string, unknown> | null {
  try {
    const v = JSON.parse(raw) as unknown;
    if (v && typeof v === "object" && !Array.isArray(v)) return v as Record<string, unknown>;
    return null;
  } catch {
    return null;
  }
}

function pickNumber(obj: Record<string, unknown> | null, key: string) {
  if (!obj) return NaN;
  const v = obj[key];
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim() !== "") return Number(v);
  return NaN;
}

export default function NetProfitYoYBar({
  incomeStatements,
  height = 260,
}: {
  incomeStatements: { reportDate: string; rawJson: string }[];
  height?: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.EChartsType | null>(null);
  const uid = useId();

  const [points, setPoints] = useState<Point[]>([]);
  const [computing, setComputing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setComputing(true);

    // 异步计算，避免阻塞首次渲染
    const handle = window.setTimeout(() => {
      if (cancelled) return;

      // 按年提取：优先取 12-31 年报，否则取当年最新一期
      const byYear = new Map<string, { reportDate: string; netProfit: number }>();
      for (const s of incomeStatements) {
        const year = String(s.reportDate ?? "").slice(0, 4);
        if (!/^\d{4}$/.test(year)) continue;
        const json = safeParse(s.rawJson);
        const np = pickNumber(json, "PARENT_NETPROFIT");
        if (!Number.isFinite(np)) continue;

        const prev = byYear.get(year);
        const prefer = (rd: string) => (rd.endsWith("-12-31") ? 2 : 1);
        if (!prev) {
          byYear.set(year, { reportDate: s.reportDate, netProfit: np });
        } else {
          const p1 = prefer(s.reportDate);
          const p0 = prefer(prev.reportDate);
          if (
            p1 > p0 ||
            (p1 === p0 && String(s.reportDate).localeCompare(prev.reportDate) > 0)
          ) {
            byYear.set(year, { reportDate: s.reportDate, netProfit: np });
          }
        }
      }

      const years = Array.from(byYear.keys()).sort((a, b) => a.localeCompare(b));
      const arr: Point[] = years.map((y) => ({ year: y, netProfit: byYear.get(y)!.netProfit }));
      for (let i = 0; i < arr.length; i++) {
        if (i === 0) continue;
        const prev = arr[i - 1].netProfit;
        const cur = arr[i].netProfit;
        if (prev === 0) continue;
        arr[i].yoy = ((cur - prev) / Math.abs(prev)) * 100;
      }

      if (!cancelled) {
        setPoints(arr);
        setComputing(false);
      }
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [incomeStatements]);

  useEffect(() => {
    // 容器可能是后渲染出来的（points 计算后才出现），所以要在容器存在时再 init
    if (!containerRef.current) return;
    if (chartRef.current) return;

    const chart = echarts.init(containerRef.current, undefined, { renderer: "canvas" });
    chartRef.current = chart;

    const onResize = () => chart.resize();
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      chart.dispose();
      chartRef.current = null;
    };
  }, [uid, computing, points.length]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    if (computing || points.length < 2) {
      chart.clear();
      return;
    }

    const years = points.map((p) => p.year);
    const yoy = points.map((p) => (typeof p.yoy === "number" ? Number(p.yoy.toFixed(2)) : null));
    const netProfitYi = points.map((p) => Number((p.netProfit / 1e8).toFixed(2)));

    chart.setOption({
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (params: unknown) => {
          const arr = Array.isArray(params) ? (params as Array<{ dataIndex: number; axisValue: string }>) : [];
          const idx = arr[0]?.dataIndex ?? 0;
          const year = years[idx] ?? arr[0]?.axisValue ?? "";
          const yoyV = yoy[idx];
          const npYi = netProfitYi[idx];

          const yoyText = typeof yoyV === "number" ? `${yoyV.toFixed(2)}%` : "—";
          const npText = Number.isFinite(npYi) ? `${npYi.toFixed(2)} 亿` : "—";

          return [
            `<div style="font-weight:600;margin-bottom:4px;">${year}</div>`,
            `<div>归母净利润：${npText}</div>`,
            `<div>同比：${yoyText}</div>`,
          ].join("");
        },
      },
      grid: { left: 16, right: 16, top: 16, bottom: 24, containLabel: true },
      xAxis: { type: "category", data: years },
      yAxis: { type: "value", axisLabel: { formatter: "{value}%" } },
      series: [
        {
          name: "归母净利润同比",
          type: "bar",
          data: yoy,
          itemStyle: {
            color: (params: { data: number | null }) => {
              const v = params.data;
              if (typeof v !== "number") return "#d9d9d9";
              // A 股习惯：涨红跌绿
              return v >= 0 ? "#ff4d4f" : "#52c41a";
            },
            borderRadius: [6, 6, 0, 0],
          },
        },
      ],
    });
  }, [points, computing]);

  return (
    <Card
      size="small"
      title="每年归母净利润同比"
      styles={{ body: { padding: 12 } }}
    >
      <Spin spinning={computing}>
        {points.length >= 2 ? (
          <div ref={containerRef} style={{ width: "100%", height }} />
        ) : !computing ? (
          <Empty description="年报数据不足，无法计算同比" />
        ) : (
          <div style={{ width: "100%", height }} />
        )}
      </Spin>
    </Card>
  );
}

