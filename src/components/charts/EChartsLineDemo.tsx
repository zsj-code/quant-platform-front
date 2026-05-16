"use client";

import { Card } from "antd";
import * as echarts from "echarts";
import { useEffect, useId, useRef } from "react";

export default function EChartsLineDemo() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.EChartsType | null>(null);
  const uid = useId();

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = echarts.init(containerRef.current, undefined, {
      renderer: "canvas",
    });
    chartRef.current = chart;

    chart.setOption({
      title: { text: "ECharts：策略净值（示例）", left: "center" },
      tooltip: { trigger: "axis" },
      grid: { left: 24, right: 24, top: 56, bottom: 24, containLabel: true },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      },
      yAxis: { type: "value", scale: true },
      series: [
        {
          name: "NAV",
          type: "line",
          smooth: true,
          showSymbol: false,
          areaStyle: { opacity: 0.08 },
          data: [1.0, 1.02, 1.01, 1.05, 1.08, 1.07, 1.12],
        },
      ],
    });

    const onResize = () => chart.resize();
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      chart.dispose();
      chartRef.current = null;
    };
  }, [uid]);

  return (
    <Card
      title="ECharts"
      size="small"
      styles={{ body: { padding: 12 } }}
      bordered
    >
      <div
        ref={containerRef}
        style={{ width: "100%", height: 360, borderRadius: 8 }}
      />
    </Card>
  );
}

