"use client";

import { Card } from "antd";
import * as d3 from "d3";
import { useEffect, useId, useRef } from "react";

type Datum = { label: string; value: number };

const data: Datum[] = [
  { label: "Alpha", value: 0.32 },
  { label: "Beta", value: 0.12 },
  { label: "Gamma", value: 0.26 },
  { label: "Delta", value: 0.18 },
  { label: "Epsilon", value: 0.41 },
];

export default function D3BarsDemo() {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const uid = useId();

  useEffect(() => {
    if (!svgRef.current) return;

    const width = 640;
    const height = 360;
    const margin = { top: 36, right: 20, bottom: 40, left: 44 };

    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const x = d3
      .scaleBand<string>()
      .domain(data.map((d) => d.label))
      .range([0, innerW])
      .padding(0.22);

    const y = d3
      .scaleLinear()
      .domain([0, d3.max(data, (d) => d.value) ?? 0])
      .nice()
      .range([innerH, 0]);

    const svg = d3.select(svgRef.current);
    svg.attr("viewBox", `0 0 ${width} ${height}`).attr("role", "img");
    svg.selectAll("*").remove();

    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    g.append("text")
      .attr("x", innerW / 2)
      .attr("y", -12)
      .attr("text-anchor", "middle")
      .attr("fill", "currentColor")
      .style("font-weight", 600)
      .text("D3：因子收益贡献（示例）");

    g.append("g")
      .attr("transform", `translate(0,${innerH})`)
      .call(d3.axisBottom(x))
      .call((sel) => sel.selectAll("text").style("font-size", "12px"));

    g.append("g")
      .call(d3.axisLeft(y).ticks(6).tickFormat(d3.format(".0%")))
      .call((sel) => sel.selectAll("text").style("font-size", "12px"));

    g.append("g")
      .attr("stroke", "rgba(0,0,0,0.08)")
      .call(d3.axisLeft(y).ticks(6).tickSize(-innerW).tickFormat(() => ""))
      .call((sel) => sel.select(".domain").remove());

    g.selectAll("rect.bar")
      .data(data, (d) => (d as Datum).label)
      .join("rect")
      .attr("class", "bar")
      .attr("x", (d) => x(d.label) ?? 0)
      .attr("y", (d) => y(d.value))
      .attr("width", x.bandwidth())
      .attr("height", (d) => innerH - y(d.value))
      .attr("rx", 6)
      .attr("fill", "#1677ff")
      .attr("opacity", 0.9);
  }, [uid]);

  return (
    <Card
      title="D3.js"
      size="small"
      styles={{ body: { padding: 12 } }}
      bordered
    >
      <svg ref={svgRef} style={{ width: "100%", height: 360 }} />
    </Card>
  );
}

