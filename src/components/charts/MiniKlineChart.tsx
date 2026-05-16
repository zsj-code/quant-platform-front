"use client";

import * as echarts from "echarts";
import { useEffect, useId, useMemo, useRef } from "react";

type K = {
  t: string;
  o: number;
  c: number;
  l: number;
  h: number;
  v: number;
};

function hashSeed(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeMockKline(code: string, n = 60): K[] {
  const seed = hashSeed(code);
  let x = seed || 1;
  const rnd = () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };

  const out: K[] = [];
  const today = new Date();
  let price = 10 + (seed % 5000) / 1000; // 10 ~ 15

  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const t = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

    const drift = (rnd() - 0.48) * 0.04;
    const vol = 0.015 + rnd() * 0.02;
    const ret = drift + (rnd() - 0.5) * vol;

    const o = price;
    const c = Math.max(0.5, o * (1 + ret));
    const hi = Math.max(o, c) * (1 + rnd() * 0.012);
    const lo = Math.min(o, c) * (1 - rnd() * 0.012);
    const v = Math.floor((0.8 + rnd() * 1.6) * 1_000_000);

    out.push({ t, o, c, l: lo, h: hi, v });
    price = c;
  }

  return out;
}

export default function MiniKlineChart({
  code,
  height = 280,
}: {
  code: string;
  height?: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const uid = useId();

  const data = useMemo(() => makeMockKline(code, 80), [code]);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = echarts.init(containerRef.current);
    const dates = data.map((d) => d.t);
    const ohlc = data.map((d) => [d.o, d.c, d.l, d.h]);
    const vol = data.map((d) => d.v);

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
        axisPointer: { type: "cross" },
        backgroundColor: "rgba(0,0,0,0.75)",
        borderWidth: 0,
        textStyle: { color: "#fff" },
      },
      dataZoom: [
        { type: "inside", xAxisIndex: [0, 1], start: 20, end: 100 },
      ],
      series: [
        {
          name: "K",
          type: "candlestick",
          data: ohlc,
          itemStyle: {
            color: "#f5222d",
            color0: "#52c41a",
            borderColor: "#f5222d",
            borderColor0: "#52c41a",
          },
        },
        {
          name: "VOL",
          type: "bar",
          xAxisIndex: 1,
          yAxisIndex: 1,
          data: vol,
          itemStyle: { color: "rgba(22,119,255,0.35)" },
        },
      ],
    });

    const onResize = () => chart.resize();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      chart.dispose();
    };
  }, [data, uid]);

  return <div ref={containerRef} style={{ width: "100%", height }} />;
}

