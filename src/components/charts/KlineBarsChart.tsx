"use client";

import type { KlineBar } from "@/lib/types";
import * as echarts from "echarts";
import { useEffect, useId, useMemo, useRef } from "react";

function formatDate(iso: string) {
  // "1991-04-03T00:00:00" -> "1991-04-03"
  return iso.slice(0, 10);
}

/** 价格两位小数 */
function fmtPrice(n: number) {
  if (!Number.isFinite(n)) return "—";
  return n.toFixed(2);
}

function fmtVolumeHands(volume: number) {
  if (!Number.isFinite(volume) || volume < 0) return "—";
  return `${Math.round(volume).toLocaleString("zh-CN")} 手`;
}

function buildKlineTooltipHtml(
  bar: KlineBar,
  opts: { upColor: string; downColor: string }
) {
  const { open: o, high: h, low: l, close: c, volume: vol } = bar;
  const diff = c - o;
  const pct = o !== 0 ? (diff / o) * 100 : 0;
  const up = diff >= 0;
  const color = up ? opts.upColor : opts.downColor;
  const arrow = up ? "↑" : "↓";
  const sign = diff >= 0 ? "+" : "";

  return [
    `<div style="line-height:1.65;font-size:13px;min-width:210px;text-align:left">`,
    `<div style="margin-bottom:4px">`,
    `<span style="opacity:0.85">收盘</span> <b style="color:#fff">${fmtPrice(c)}</b>`,
    `　<span style="opacity:0.85">较开盘</span> `,
    `<span style="color:${color};font-weight:600">${arrow} ${sign}${fmtPrice(diff)}（${sign}${pct.toFixed(2)}%）</span>`,
    `</div>`,
    `<div style="opacity:0.95;margin-bottom:2px">`,
    `开盘 ${fmtPrice(o)}　最高 ${fmtPrice(h)}　最低 ${fmtPrice(l)}`,
    `</div>`,
    `<div style="opacity:0.75;font-size:12px">`,
    `成交量 <b style="color:#fff">${fmtVolumeHands(vol)}</b>`,
    `</div>`,
    `</div>`,
  ].join("");
}

export default function KlineBarsChart({
  bars,
  height = 320,
  onReachLeftEdge,
  onReachRightEdge,
}: {
  bars: KlineBar[];
  height?: number;
  onReachLeftEdge?: () => void;
  onReachRightEdge?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const uid = useId();
  const lastTriggerRef = useRef<number>(0);
  const lastZoomRef = useRef<{ start: number; end: number } | null>(null);
  const debounceRef = useRef<number | null>(null);

  const sorted = useMemo(() => {
    return [...bars].sort((a, b) => a.barTime.localeCompare(b.barTime));
  }, [bars]);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = echarts.init(containerRef.current);
    const upColor = "#f5222d";
    const downColor = "#52c41a";
    const isMinuteLevel =
      !!sorted[0]?.intervalType &&
      sorted[0].intervalType !== "M" &&
      sorted[0].intervalType.startsWith("M");
    // 日/周/月/年：hover 显示 yyyy-MM-dd；分钟级：直接展示 barTime（不格式化）
    const dates = sorted.map((d) => (isMinuteLevel ? d.barTime : formatDate(d.barTime)));
    const ohlc = sorted.map((d) => [d.open, d.close, d.low, d.high]);
    const vol = sorted.map((d) => d.volume);

    chart.setOption({
      animation: false,
      grid: [
        { left: 12, right: 12, top: 12, height: "70%" },
        { left: 12, right: 12, top: "76%", height: "18%" },
      ],
      xAxis: [
        {
          type: "category",
          data: dates,
          boundaryGap: true,
          axisLabel: { show: false },
          axisTick: { show: false },
          axisLine: { lineStyle: { color: "rgba(0,0,0,0.12)" } },
          splitLine: { show: false },
        },
        {
          type: "category",
          gridIndex: 1,
          data: dates,
          boundaryGap: true,
          axisLabel: { show: false },
          axisTick: { show: false },
          axisLine: { show: false },
          splitLine: { show: false },
        },
      ],
      yAxis: [
        {
          scale: true,
          splitNumber: 4,
          axisLabel: { inside: true, margin: 4 },
          splitLine: { lineStyle: { color: "rgba(0,0,0,0.06)" } },
        },
        {
          gridIndex: 1,
          scale: true,
          axisLabel: { show: false },
          axisTick: { show: false },
          axisLine: { show: false },
          splitLine: { show: false },
        },
      ],
      tooltip: {
        trigger: "axis",
        confine: true,
        axisPointer: {
          type: "cross",
          lineStyle: { color: "rgba(255,255,255,0.35)", width: 1 },
          crossStyle: { color: "rgba(255,255,255,0.35)" },
        },
        backgroundColor: "rgba(0,0,0,0.82)",
        borderWidth: 0,
        padding: [10, 12],
        textStyle: { color: "#fff" },
        formatter: (params: unknown) => {
          const list = params as Array<{ dataIndex?: number }>;
          const idx = list?.[0]?.dataIndex;
          if (idx === undefined || idx < 0) return "";
          const bar = sorted[idx];
          if (!bar) return "";
          return buildKlineTooltipHtml(bar, { upColor, downColor });
        },
      },
      dataZoom: [
        {
          type: "inside",
          xAxisIndex: [0, 1],
          start: 60,
          end: 100,
          // 避免拖动过程中频繁触发导致“卡顿”
          realtime: false,
        },
      ],
      series: [
        {
          name: "K",
          type: "candlestick",
          data: ohlc,
          itemStyle: {
            color: upColor,
            color0: downColor,
            borderColor: upColor,
            borderColor0: downColor,
          },
        },
        {
          name: "VOL",
          type: "bar",
          xAxisIndex: 1,
          yAxisIndex: 1,
          data: vol,
          itemStyle: {
            color: (params: { dataIndex: number }) => {
              const k = ohlc[params.dataIndex];
              if (!k) return "rgba(0,0,0,0.15)";
              const open = k[0];
              const close = k[1];
              return close >= open ? upColor : downColor;
            },
          },
        },
      ],
    });

    const EDGE_THRESHOLD = 5; // %，放宽一点更稳

    const getStartEndFromEvent = (evt: unknown) => {
      const e = evt as {
        start?: number;
        end?: number;
        batch?: Array<{ start?: number; end?: number }>;
      };
      const start =
        typeof e.start === "number"
          ? e.start
          : typeof e.batch?.[0]?.start === "number"
            ? e.batch[0].start
            : undefined;
      const end =
        typeof e.end === "number"
          ? e.end
          : typeof e.batch?.[0]?.end === "number"
            ? e.batch[0].end
            : undefined;
      return { start, end };
    };

    const onDataZoom = (evt: unknown) => {
      const { start, end } = getStartEndFromEvent(evt);
      if (start === undefined || end === undefined) return;

      const prev = lastZoomRef.current;
      lastZoomRef.current = { start, end };

      // 去抖：拖动/缩放停止后再判断边界，减少“卡顿”和误触发
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      debounceRef.current = window.setTimeout(() => {
        const reachLeft = start <= EDGE_THRESHOLD;
        const reachRight = end >= 100 - EDGE_THRESHOLD;
        if (!reachLeft && !reachRight) return;

        const movedRight = prev ? start > prev.start || end > prev.end : false;
        const movedLeft = prev ? start < prev.start || end < prev.end : false;

        // 两边都到达时，用移动方向决定触发哪边
        const shouldTriggerLeft =
          reachLeft && (!reachRight || movedLeft || !movedRight);
        const shouldTriggerRight =
          reachRight && (!reachLeft || movedRight || !movedLeft);

        if (shouldTriggerLeft && !onReachLeftEdge) return;
        if (shouldTriggerRight && !onReachRightEdge) return;

        const now = Date.now();
        if (now - lastTriggerRef.current < 900) return;
        lastTriggerRef.current = now;

        if (shouldTriggerLeft) onReachLeftEdge?.();
        else if (shouldTriggerRight) onReachRightEdge?.();
      }, 160);
    };

    chart.on("datazoom", onDataZoom);

    const onResize = () => chart.resize();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      chart.off("datazoom", onDataZoom);
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
      chart.dispose();
    };
  }, [sorted, uid, onReachLeftEdge, onReachRightEdge]);

  return <div ref={containerRef} style={{ width: "100%", height }} />;
}

