import type { WorkflowStepRecord } from "./types";

/** Timeline 圆点与向下连线的颜色（Ant Design `Timeline` items.color 预设） */
export function workflowStepTimelineColor(st: WorkflowStepRecord): string {
  const raw = String(st.status ?? "").trim();
  const s = raw.toUpperCase();
  if (s === "SKIPPED") return "gray";
  if (s === "FAILED" || raw.includes("失败")) return "red";
  if (s === "SUCCEEDED") return "green";
  return "blue";
}

/** 最终信号枚举 → 中文（交易决策页、历史详情等共用） */
export function formatFinalSignalDisplay(raw: string | null | undefined): string {
  if (!raw?.trim()) return "—";
  const u = raw.trim().toUpperCase();
  switch (u) {
    case "HOLD":
      return "持有";
    case "BUY":
      return "买入";
    case "SELL":
      return "卖出";
    default:
      return raw.trim();
  }
}

/** Ant Design `Tag` 预设色：买入红、卖出绿、持有蓝 */
export function finalSignalTagColor(raw: string | null | undefined): string {
  if (!raw?.trim()) return "default";
  const u = raw.trim().toUpperCase();
  const cn = raw.trim();
  if (u === "BUY" || cn.includes("买") || cn.includes("多")) return "error";
  if (u === "SELL" || cn.includes("卖") || cn.includes("空")) return "success";
  if (u === "HOLD" || cn.includes("持有")) return "processing";
  return "default";
}

/** 编排 stepKey → 界面展示文案 */
export const WORKFLOW_STEP_KEY_LABELS: Record<string, string> = {
  AGENT_FUNDAMENTAL: "基本面分析师",
  AGENT_TECHNICAL: "技术面分析师",
  AGENT_SENTIMENT: "情绪分析师",
  AGENT_RISK: "风控分析师",
  AGGREGATE_SIGNALS: "聚合信号",
  TRADER_LLM_SUMMARY: "大模型摘要",
};

export function formatWorkflowStepLabel(
  stepKey?: string | null,
  stepName?: string | null
): string {
  const raw = (stepKey ?? stepName)?.trim();
  if (!raw) return "—";
  return WORKFLOW_STEP_KEY_LABELS[raw] ?? raw;
}

/** 角色中文标签的区分色（Ant Design Tag `color` 预设） */
export function workflowStepTagColor(
  stepKey?: string | null,
  stepName?: string | null
):
  | "blue"
  | "cyan"
  | "magenta"
  | "volcano"
  | "gold"
  | "purple"
  | "default" {
  const raw = (stepKey ?? stepName)?.trim();
  if (!raw) return "default";
  switch (raw) {
    case "AGENT_FUNDAMENTAL":
      return "blue";
    case "AGENT_TECHNICAL":
      return "cyan";
    case "AGENT_SENTIMENT":
      return "magenta";
    case "AGENT_RISK":
      return "volcano";
    case "AGGREGATE_SIGNALS":
      return "gold";
    case "TRADER_LLM_SUMMARY":
      return "purple";
    default:
      return "default";
  }
}

/** 与后端约定：用 orderIndex（0–5）优先排序，其次 stepKey；不依赖 SSE 到达顺序 */
export function sortWorkflowSteps(steps: WorkflowStepRecord[]): WorkflowStepRecord[] {
  return [...steps].sort((a, b) => {
    const oa = typeof a.orderIndex === "number" && Number.isFinite(a.orderIndex) ? a.orderIndex : 999;
    const ob = typeof b.orderIndex === "number" && Number.isFinite(b.orderIndex) ? b.orderIndex : 999;
    if (oa !== ob) return oa - ob;
    return String(a.stepKey ?? a.stepName ?? "").localeCompare(String(b.stepKey ?? b.stepName ?? ""));
  });
}

export function upsertWorkflowStep(
  prev: WorkflowStepRecord[],
  incoming: WorkflowStepRecord
): WorkflowStepRecord[] {
  const key = incoming.stepKey ?? incoming.stepName;
  if (!key) return sortWorkflowSteps([...prev, incoming]);
  const idx = prev.findIndex((s) => (s.stepKey ?? s.stepName) === key);
  if (idx === -1) return sortWorkflowSteps([...prev, incoming]);
  const copy = [...prev];
  copy[idx] = { ...copy[idx], ...incoming };
  return sortWorkflowSteps(copy);
}
