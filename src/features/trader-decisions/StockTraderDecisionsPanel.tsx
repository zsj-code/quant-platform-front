"use client";

import { LlmSummaryMarkdown } from "@/features/trader-decision/LlmSummaryMarkdown";
import {
  finalSignalTagColor,
  formatFinalSignalDisplay,
  sortWorkflowSteps,
  workflowStepTimelineColor,
} from "@/features/trader-decision/stepUtils";
import {
  AgentFundamental,
  AgentRisk,
  AgentSentiment,
  AgentTechnical,
} from "@/features/trader-decision/agentDecisionPanels";
import type { TraderDecisionResult } from "@/features/trader-decision/types";
import { WorkflowStepContent } from "@/features/trader-decision/WorkflowStepBlock";
import {
  getTraderDecisionsPage,
  traderDecisionPdfExportPath,
  traderDecisionPdfPreviewPath,
} from "@/features/trader-decisions/api";
import type { TraderDecisionPageRecord } from "@/features/trader-decisions/types";
import { CopyOutlined, DownloadOutlined, EyeOutlined } from "@ant-design/icons";
import {
  Alert,
  Button,
  Card,
  Collapse,
  Descriptions,
  Empty,
  Modal,
  Space,
  Spin,
  Table,
  Tabs,
  Tag,
  Timeline,
  Typography,
  theme,
} from "antd";
import type { TableColumnsType } from "antd";
import { useCallback, useEffect, useMemo, useState } from "react";

function parseDecisionJson(raw: string | null | undefined): Partial<TraderDecisionResult> | null {
  if (!raw?.trim()) return null;
  try {
    const o = JSON.parse(raw) as unknown;
    if (o && typeof o === "object" && !Array.isArray(o)) {
      return o as Partial<TraderDecisionResult>;
    }
    return null;
  } catch {
    return null;
  }
}

function prettyJson(raw: string | null | undefined): string {
  if (!raw?.trim()) return "—";
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export default function StockTraderDecisionsPanel({ code }: { code: string }) {
  const { token } = theme.useToken();
  const [current, setCurrent] = useState(1);
  const [size, setSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [records, setRecords] = useState<TraderDecisionPageRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailRecord, setDetailRecord] = useState<TraderDecisionPageRecord | null>(null);

  const load = useCallback(async () => {
    if (!code.trim()) {
      setRecords([]);
      setTotal(0);
      return;
    }
    setLoading(true);
    try {
      const data = await getTraderDecisionsPage({ code: code.trim(), current, size });
      setRecords(data.records ?? []);
      setTotal(data.total ?? 0);
    } catch {
      setRecords([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [code, current, size]);

  useEffect(() => {
    load();
  }, [load]);

  const columns = useMemo<TableColumnsType<TraderDecisionPageRecord>>(
    () => [
      {
        title: "完成时间",
        dataIndex: "finishedAt",
        width: 170,
        ellipsis: true,
        render: (v: unknown) => (v != null && String(v).trim() ? String(v) : "—"),
      },
      {
        title: "状态",
        dataIndex: "status",
        width: 110,
        render: (v: unknown) => {
          const s = v != null ? String(v) : "";
          const ok = s.toUpperCase() === "SUCCEEDED" || s.includes("成功");
          return <Tag color={ok ? "success" : s.toUpperCase().includes("FAIL") ? "error" : "default"}>{s || "—"}</Tag>;
        },
      },
      {
        title: "信号",
        key: "signal",
        width: 100,
        render: (_, row) => {
          const d = parseDecisionJson(row.decisionJson ?? undefined);
          const sig = d?.finalSignal;
          return sig ? (
            <Tag color={finalSignalTagColor(sig)}>{formatFinalSignalDisplay(sig)}</Tag>
          ) : (
            "—"
          );
        },
      },
      {
        title: "综合分",
        key: "score",
        width: 96,
        render: (_, row) => {
          const d = parseDecisionJson(row.decisionJson ?? undefined);
          const sc = d?.compositeScore;
          return sc != null && Number.isFinite(Number(sc)) ? String(sc) : "—";
        },
      },
      {
        title: "来源",
        dataIndex: "sourceChannel",
        width: 130,
        ellipsis: true,
        render: (v: unknown) => (v != null && String(v).trim() ? String(v) : "—"),
      },
      {
        title: "操作",
        key: "action",
        width: 88,
        fixed: "right",
        render: (_, row) => (
          <Button
            type="link"
            size="small"
            onClick={() => {
              setDetailRecord(row);
              setDetailOpen(true);
            }}
          >
            查看
          </Button>
        ),
      },
    ],
    []
  );

  const detailParsed = useMemo(
    () => parseDecisionJson(detailRecord?.decisionJson ?? undefined),
    [detailRecord?.decisionJson]
  );
  const detailSteps = useMemo(() => {
    const raw = detailRecord?.steps;
    if (!Array.isArray(raw)) return [];
    return sortWorkflowSteps(raw);
  }, [detailRecord?.steps]);

  /** 独立列 llmSummaryText 优先，否则用 decisionJson.llmSummary（与流式页 decision.llmSummary 对齐） */
  const detailLlmSummaryMarkdown = useMemo(() => {
    const fromCol = detailRecord?.llmSummaryText?.trim();
    if (fromCol) return fromCol;
    return detailParsed?.llmSummary?.trim() ?? "";
  }, [detailRecord?.llmSummaryText, detailParsed?.llmSummary]);

  const detailHasAgentTabs = useMemo(() => {
    if (!detailParsed) return false;
    return Boolean(
      detailParsed.fundamental ||
        detailParsed.technical ||
        detailParsed.sentiment ||
        detailParsed.risk
    );
  }, [detailParsed]);

  const detailSecCodeForChart = useMemo(() => {
    const raw =
      (detailRecord?.secCode && String(detailRecord.secCode).trim()) ||
      (detailRecord?.requestCodeRaw && String(detailRecord.requestCodeRaw).trim()) ||
      code.trim();
    return raw || "—";
  }, [detailRecord?.secCode, detailRecord?.requestCodeRaw, code]);

  return (
    <>
      <div
        style={{
          overflow: "auto",
          maxHeight: "min(58vh, 620px)",
          paddingRight: 4,
        }}
      >
        <Spin spinning={loading}>
          <Table<TraderDecisionPageRecord>
            size="small"
            rowKey={(r) => r.id}
            columns={columns}
            dataSource={records}
            scroll={{ x: 900 }}
            pagination={{
              current,
              pageSize: size,
              total,
              showSizeChanger: true,
              showTotal: (t) => `共 ${t} 条`,
              onChange: (page, pageSize) => {
                setCurrent(page);
                setSize(pageSize ?? 20);
              },
            }}
            locale={{ emptyText: code.trim() ? "暂无记录" : "无证券代码" }}
          />
        </Spin>
      </div>

      <Modal
        title="交易决策分析详情"
        open={detailOpen}
        onCancel={() => {
          setDetailOpen(false);
          setDetailRecord(null);
        }}
        footer={
          <Space wrap>
            <Button
              icon={<EyeOutlined />}
              disabled={!detailRecord?.id}
              onClick={() => {
                if (!detailRecord?.id) return;
                window.open(traderDecisionPdfPreviewPath(detailRecord.id), "_blank", "noopener,noreferrer");
              }}
            >
              PDF 预览
            </Button>
            <Button
              icon={<DownloadOutlined />}
              disabled={!detailRecord?.id}
              onClick={() => {
                if (!detailRecord?.id) return;
                window.open(traderDecisionPdfExportPath(detailRecord.id), "_blank", "noopener,noreferrer");
              }}
            >
              导出 PDF
            </Button>
            <Button type="primary" onClick={() => setDetailOpen(false)}>
              关闭
            </Button>
          </Space>
        }
        width="min(1200px, 96vw)"
        centered
        zIndex={1200}
        destroyOnHidden
        styles={{
          body: { maxHeight: "calc(100vh - 180px)", overflowY: "auto", paddingTop: 8 },
        }}
      >
        {detailRecord ? (
          <Space orientation="vertical" size={12} style={{ width: "100%" }}>
            <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }} style={{ width: "100%" }}>
              <Descriptions.Item label="workflowRunKey" span={2}>
                <Typography.Text code copyable={{ text: String(detailRecord.workflowRunKey ?? "") }}>
                  {detailRecord.workflowRunKey ?? "—"}
                </Typography.Text>
              </Descriptions.Item>
              {(detailRecord.secCode ?? detailRecord.requestCodeRaw) ? (
                <Descriptions.Item label="证券代码" span={2}>
                  {String(detailRecord.secCode ?? detailRecord.requestCodeRaw ?? "").trim() || "—"}
                </Descriptions.Item>
              ) : null}
              <Descriptions.Item label="状态" span={2}>
                {detailRecord.status ?? "—"}
              </Descriptions.Item>
              <Descriptions.Item label="开始">{detailRecord.startedAt ?? "—"}</Descriptions.Item>
              <Descriptions.Item label="结束">{detailRecord.finishedAt ?? "—"}</Descriptions.Item>
            </Descriptions>

            {detailRecord.errorMessage?.trim() ? (
              <Alert type="error" showIcon message={detailRecord.errorMessage} />
            ) : null}

            {detailParsed?.finalSignal || detailParsed?.compositeScore != null ? (
              <Space wrap align="center">
                <Typography.Text type="secondary">最终信号</Typography.Text>
                <Tag color={finalSignalTagColor(detailParsed?.finalSignal)}>
                  {formatFinalSignalDisplay(detailParsed?.finalSignal)}
                </Tag>
                <Typography.Text type="secondary">【最终得分】</Typography.Text>
                <Typography.Text strong>
                  {detailParsed?.compositeScore != null ? String(detailParsed.compositeScore) : "—"}
                </Typography.Text>
              </Space>
            ) : null}

            {detailParsed?.reason?.trim() ? (
              <Collapse
                size="small"
                items={[
                  {
                    key: "reason",
                    label: "协调说明 reason",
                    children: (
                      <Typography.Paragraph style={{ marginBottom: 0, whiteSpace: "pre-wrap", fontSize: 13 }}>
                        {detailParsed.reason}
                      </Typography.Paragraph>
                    ),
                  },
                ]}
              />
            ) : null}

            <div>
              <Space align="center" style={{ marginBottom: 8 }}>
                <Typography.Text strong>模型摘要</Typography.Text>
                {detailLlmSummaryMarkdown ? (
                  <Button
                    type="link"
                    size="small"
                    icon={<CopyOutlined />}
                    onClick={() => navigator.clipboard.writeText(detailLlmSummaryMarkdown)}
                  >
                    复制原文
                  </Button>
                ) : null}
              </Space>
              {detailLlmSummaryMarkdown ? (
                <LlmSummaryMarkdown markdown={detailLlmSummaryMarkdown} />
              ) : (
                <Typography.Text type="secondary">—</Typography.Text>
              )}
            </div>

            {detailHasAgentTabs ? (
              <Card size="small" title="Agent 明细">
                <Tabs
                  destroyOnHidden={false}
                  items={[
                    {
                      key: "fundamental",
                      label: "基本面",
                      children: <AgentFundamental data={detailParsed?.fundamental ?? undefined} />,
                    },
                    {
                      key: "technical",
                      label: "技术面",
                      children: (
                        <AgentTechnical data={detailParsed?.technical ?? undefined} code={detailSecCodeForChart} />
                      ),
                    },
                    {
                      key: "sentiment",
                      label: "情绪",
                      children: <AgentSentiment data={detailParsed?.sentiment ?? undefined} />,
                    },
                    {
                      key: "risk",
                      label: "风控",
                      children: <AgentRisk data={detailParsed?.risk ?? undefined} />,
                    },
                  ]}
                />
              </Card>
            ) : null}

            {detailSteps.length > 0 ? (
              <div>
                <Typography.Text strong style={{ display: "block", marginBottom: 8 }}>
                  工作流步骤
                </Typography.Text>
                <Timeline
                  items={detailSteps.map((st, i) => ({
                    key: `${detailRecord.id}-step-${i}`,
                    color: workflowStepTimelineColor(st),
                    children: <WorkflowStepContent st={st} token={token} stepDetailVariant="inline" />,
                  }))}
                />
              </div>
            ) : null}

            <Collapse
              size="small"
              items={[
                {
                  key: "json",
                  label: "decisionJson（原始）",
                  children: (
                    <Typography.Paragraph
                      style={{
                        marginBottom: 0,
                        whiteSpace: "pre-wrap",
                        fontFamily:
                          "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
                        fontSize: 11,
                        maxHeight: 320,
                        overflow: "auto",
                      }}
                      copyable={detailRecord.decisionJson?.trim() ? { text: detailRecord.decisionJson } : false}
                    >
                      {prettyJson(detailRecord.decisionJson ?? undefined)}
                    </Typography.Paragraph>
                  ),
                },
              ]}
            />
          </Space>
        ) : (
          <Empty description="无数据" />
        )}
      </Modal>
    </>
  );
}
