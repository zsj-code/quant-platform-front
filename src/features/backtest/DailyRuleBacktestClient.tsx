"use client";

import { getDailyRuleBacktest } from "@/features/backtest/api";
import { BarChartOutlined } from "@ant-design/icons";
import {
  Button,
  Card,
  Col,
  Form,
  Input,
  InputNumber,
  Row,
  Space,
  Typography,
  message,
} from "antd";
import { useMemo, useState } from "react";

function stringifyData(data: unknown): string {
  try {
    return JSON.stringify(data, null, 2);
  } catch {
    return String(data);
  }
}

export default function DailyRuleBacktestClient() {
  const [form] = Form.useForm();
  const [msg, contextHolder] = message.useMessage();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<unknown>(null);

  const onFinish = async (values: {
    code: string;
    startDate: string;
    endDate: string;
    initialCash: number;
    commissionRate: number;
  }) => {
    setLoading(true);
    setResult(null);
    try {
      const data = await getDailyRuleBacktest({
        code: values.code,
        startDate: values.startDate,
        endDate: values.endDate,
        initialCash: values.initialCash,
        commissionRate: values.commissionRate,
      });
      setResult(data);
      msg.success("回测完成");
    } catch (e) {
      msg.error(
        `回测失败：${e instanceof Error ? e.message : "unknown error"}`
      );
    } finally {
      setLoading(false);
    }
  };

  const resultText = useMemo(() => stringifyData(result), [result]);

  return (
    <>
      {contextHolder}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          <Card
            title={
              <Space>
                <BarChartOutlined />
                <span>日频规则回测</span>
              </Space>
            }
            variant="outlined"
          >
            <Form
              form={form}
              layout="vertical"
              onFinish={onFinish}
              initialValues={{
                initialCash: 100000,
                commissionRate: 0.00025,
              }}
            >
              <Form.Item
                label="股票代码"
                name="code"
                rules={[{ required: true, message: "请输入代码" }]}
              >
                <Input placeholder="例如：600000" allowClear />
              </Form.Item>
              <Form.Item
                label="开始日期"
                name="startDate"
                rules={[{ required: true, message: "请输入开始日期" }]}
              >
                <Input placeholder="YYYY-MM-DD" allowClear />
              </Form.Item>
              <Form.Item
                label="结束日期"
                name="endDate"
                rules={[{ required: true, message: "请输入结束日期" }]}
              >
                <Input placeholder="YYYY-MM-DD" allowClear />
              </Form.Item>
              <Form.Item label="初始资金（元）" name="initialCash">
                <InputNumber
                  style={{ width: "100%" }}
                  min={1}
                  step={10000}
                />
              </Form.Item>
              <Form.Item label="交易费率（百分比数值）" name="commissionRate">
                <InputNumber
                  style={{ width: "100%" }}
                  min={0}
                  step={0.00001}
                />
              </Form.Item>
              <Form.Item>
                <Button type="primary" htmlType="submit" loading={loading} block>
                  运行回测
                </Button>
              </Form.Item>
            </Form>
          </Card>
        </Col>
        <Col xs={24} lg={14}>
          <Card title="回测结果" variant="outlined">
            {result === null ? (
              <Typography.Text type="secondary">
                填写参数后点击「运行回测」查看结果。
              </Typography.Text>
            ) : (
              <pre
                style={{
                  margin: 0,
                  maxHeight: "70vh",
                  overflow: "auto",
                  fontSize: 12,
                  lineHeight: 1.5,
                }}
              >
                {resultText}
              </pre>
            )}
          </Card>
        </Col>
      </Row>
    </>
  );
}
