"use client";

import { Card, Typography } from "antd";
import type { ReactNode } from "react";

export default function PlaceholderPanel({
  title,
  description,
  extra,
  height = 360,
}: {
  title: string;
  description?: ReactNode;
  extra?: ReactNode;
  height?: number;
}) {
  return (
    <Card title={title} extra={extra} variant="outlined">
      <div style={{ minHeight: height }}>
        {description ? (
          <Typography.Paragraph type="secondary" style={{ marginTop: 0 }}>
            {description}
          </Typography.Paragraph>
        ) : null}
      </div>
    </Card>
  );
}

