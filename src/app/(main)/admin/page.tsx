"use client";

import PlaceholderPanel from "@/components/dashboard/PlaceholderPanel";
import HealthPanel from "@/features/health/components/HealthPanel";
import { Col, Row } from "antd";

export default function AdminPage() {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} xl={12}>
        <HealthPanel />
      </Col>
      <Col xs={24} xl={12}>
        <PlaceholderPanel
          title="任务/数据同步（占位）"
          description="后续可放：同步任务队列、失败重试、数据质量统计等。"
          height={340}
        />
      </Col>
      <Col xs={24}>
        <PlaceholderPanel
          title="审计日志（占位）"
          description="后续可放：用户操作审计、权限变更记录等。"
          height={420}
        />
      </Col>
    </Row>
  );
}

