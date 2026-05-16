"use client";

import type { ReactNode } from "react";
import {
  Alert,
  Collapse,
  Space,
  Tag,
  Typography,
} from "antd";
import { LlmSummaryMarkdown } from "./LlmSummaryMarkdown";
import {
  formatWorkflowStepLabel,
  workflowStepTagColor,
} from "./stepUtils";
import type { WorkflowStepRecord } from "./types";

const LLM_STEP_KEYS = [
  "llmSystemPrompt",
  "llm_system_prompt",
  "llmUserPrompt",
  "llm_user_prompt",
  "llmResponseText",
  "llm_response_text",
] as const;

function readStepLlmString(st: WorkflowStepRecord, camel: string, snake: string): string | null | undefined {
  const o = st as Record<string, unknown>;
  const c = o[camel];
  const s = o[snake];
  if (typeof c === "string") return c;
  if (typeof s === "string") return s;
  if (c === null || s === null) return null;
  return undefined;
}

function stepHasLlmPayload(st: WorkflowStepRecord): boolean {
  const o = st as Record<string, unknown>;
  return LLM_STEP_KEYS.some((k) => k in o);
}

function WorkflowStepMarkdownReadonly({
  text,
  fallback,
  maxHeightPx = 420,
}: {
  text: string | null | undefined;
  fallback: ReactNode;
  maxHeightPx?: number;
}) {
  const t = typeof text === "string" ? text.trim() : "";
  if (!t || text == null) {
    return (
      <Typography.Text type="secondary" style={{ fontSize: 14 }}>
        {fallback}
      </Typography.Text>
    );
  }
  return (
    <div style={{ maxHeight: maxHeightPx, overflow: "auto", fontSize: 14 }}>
      <LlmSummaryMarkdown markdown={text} />
    </div>
  );
}

function WorkflowStepLlmField({
  title,
  border,
  fill,
  radius,
  pad,
  children,
}: {
  title: string;
  border: string;
  fill: string;
  radius: number;
  pad: number;
  children: ReactNode;
}) {
  return (
    <div style={{ width: "100%", maxWidth: "100%" }}>
      <Typography.Text strong style={{ fontSize: 14, display: "block", marginBottom: 8 }}>
        {title}
      </Typography.Text>
      <div
        style={{
          padding: pad,
          border: `1px solid ${border}`,
          borderRadius: radius,
          background: fill,
          maxWidth: "100%",
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function isWorkflowStepFailed(st: WorkflowStepRecord): boolean {
  const s = String(st.status ?? "");
  return s.toUpperCase() === "FAILED" || s.includes("失败");
}

export function WorkflowStepContent({
  st,
  token,
  stepDetailVariant = "collapse",
  showLlmPromptFields = true,
}: {
  st: WorkflowStepRecord;
  token: {
    boxShadowTertiary: string;
    colorBorderSecondary?: string;
    colorFillAlter?: string;
    borderRadius?: number;
    paddingSM?: number;
    paddingMD?: number;
  };
  stepDetailVariant?: "collapse" | "inline";
  /** 为 false 时隐藏大模型系统/用户提示词（仅保留输出结果等） */
  showLlmPromptFields?: boolean;
}) {
  const detail = st.detail?.trim() ?? "";
  const failed = isWorkflowStepFailed(st);
  const statusText = st.status != null && String(st.status).trim() ? String(st.status) : "";
  const statusUpper = statusText.trim().toUpperCase();
  const showNonFailedStatus = Boolean(statusText && !failed && statusUpper !== "SUCCEEDED");
  const border = token.colorBorderSecondary ?? "rgba(0,0,0,0.06)";
  const fill = token.colorFillAlter ?? "rgba(0,0,0,0.02)";
  const radius = token.borderRadius ?? 6;
  const pad = token.paddingMD ?? 12;

  return (
    <Space orientation="vertical" size={12} style={{ width: "100%", maxWidth: "100%" }}>
      <Tag
        color={workflowStepTagColor(st.stepKey, st.stepName)}
        bordered={false}
        style={{
          margin: 0,
          fontSize: 14,
          fontWeight: 600,
          lineHeight: "24px",
          padding: "4px 14px",
          borderRadius: 8,
          boxShadow: token.boxShadowTertiary,
        }}
      >
        {formatWorkflowStepLabel(st.stepKey, st.stepName)}
      </Tag>
      {(st.startedAt || st.finishedAt) && (
        <Typography.Text type="secondary" style={{ fontSize: 13, lineHeight: "20px" }}>
          {st.startedAt ?? "—"} → {st.finishedAt ?? "—"}
        </Typography.Text>
      )}
      {failed && statusText ? (
        <Alert type="error" showIcon message={`状态：${statusText}`} style={{ padding: "10px 12px", fontSize: 14 }} />
      ) : showNonFailedStatus ? (
        <Typography.Text type="secondary" style={{ fontSize: 13, lineHeight: "20px" }}>
          状态：{statusText}
        </Typography.Text>
      ) : null}
      {detail ? (
        stepDetailVariant === "inline" ? (
          <div
            style={{
              marginTop: 4,
              padding: pad,
              border: `1px solid ${border}`,
              borderRadius: radius,
              background: fill,
              maxWidth: "100%",
            }}
          >
            <Typography.Paragraph
              style={{
                marginBottom: 0,
                whiteSpace: "pre-wrap",
                fontSize: 14,
                lineHeight: 1.65,
                maxHeight: 380,
                overflow: "auto",
              }}
            >
              {detail}
            </Typography.Paragraph>
          </div>
        ) : (
          <Collapse
            size="middle"
            defaultActiveKey={[]}
            items={[
              {
                key: "detail",
                label: `步骤详情${detail.length > 80 ? `（${detail.length} 字）` : ""}`,
                children: (
                  <Typography.Paragraph
                    style={{
                      marginBottom: 0,
                      whiteSpace: "pre-wrap",
                      fontSize: 14,
                      lineHeight: 1.65,
                      maxHeight: 400,
                      overflow: "auto",
                    }}
                  >
                    {detail}
                  </Typography.Paragraph>
                ),
              },
            ]}
          />
        )
      ) : null}
      {stepHasLlmPayload(st) ? (
        <Space orientation="vertical" size={14} style={{ width: "100%", maxWidth: "100%" }}>
          {showLlmPromptFields ? (
            <>
              <WorkflowStepLlmField title="大模型系统提示词" border={border} fill={fill} radius={radius} pad={pad}>
                <WorkflowStepMarkdownReadonly
                  text={readStepLlmString(st, "llmSystemPrompt", "llm_system_prompt")}
                  fallback="未调用"
                />
              </WorkflowStepLlmField>
              <WorkflowStepLlmField title="大模型用户提示词" border={border} fill={fill} radius={radius} pad={pad}>
                <WorkflowStepMarkdownReadonly
                  text={readStepLlmString(st, "llmUserPrompt", "llm_user_prompt")}
                  fallback="—"
                />
              </WorkflowStepLlmField>
            </>
          ) : null}
          <WorkflowStepLlmField title="大模型输出结果" border={border} fill={fill} radius={radius} pad={pad}>
            <WorkflowStepMarkdownReadonly
              text={readStepLlmString(st, "llmResponseText", "llm_response_text")}
              fallback="—"
              maxHeightPx={560}
            />
          </WorkflowStepLlmField>
        </Space>
      ) : null}
    </Space>
  );
}
