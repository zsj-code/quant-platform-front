"use client";

import PlaceholderPanel from "@/components/dashboard/PlaceholderPanel";
import { Col, Row } from "antd";

export default function MarketPage() {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} xl={12}>
        <PlaceholderPanel
          title="市场概览（占位）"
          description="后续可放：涨跌分布、成交额、涨跌停、资金流等。"
          height={340}
        />
      </Col>
      <Col xs={24} xl={12}>
        <PlaceholderPanel
          title="板块热力图（占位）"
          description="后续用 ECharts Treemap：点击板块联动股票页面的列表过滤。"
          height={340}
        />
      </Col>

      <Col xs={24} xl={16}>
        <PlaceholderPanel
          title="异动/机会流（占位）"
          description="后续可放：异动信号流（突破/放量/资金流入），点击行可跳转到股票页并定位代码。"
          height={520}
        />
      </Col>

      <Col xs={24} xl={8}>
        <PlaceholderPanel
          title="自选（占位）"
          description="后续可放：自选分组、拖拽排序、标签与提醒。"
          height={520}
        />
      </Col>
    </Row>
  );
}

