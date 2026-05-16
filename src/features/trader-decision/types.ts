/**
 * 与后端 TraderDecisionResult / 各 Agent DTO 对齐（字段多为可选，避免接口微调时崩 UI）
 */

export type DailyBar = {
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  volume?: number;
  barTime?: string;
  date?: string;
  time?: string;
  [key: string]: unknown;
};

export type FundamentalAgent = {
  score?: number;
  reportPeriodCount?: number;
  peTtm?: number;
  researchNoteCount?: number;
  detailNote?: string;
  llmInsight?: string;
  [key: string]: unknown;
};

export type TechnicalAgent = {
  signal?: string;
  confidence?: number;
  recentDailyBars?: DailyBar[];
  detailNote?: string;
  llmInsight?: string;
  [key: string]: unknown;
};

export type SentimentAgent = {
  sentimentIndex?: number;
  announcementCount?: number;
  detailNote?: string;
  llmInsight?: string;
  sectorChangePct?: number;
  stockChangePct?: number;
  [key: string]: unknown;
};

export type RiskAgent = {
  suggestedPositionPct?: number;
  stopLossHint?: number;
  volatilityHint?: string;
  detailNote?: string;
  llmInsight?: string;
  tPlusOneSettlementNote?: string;
  [key: string]: unknown;
};

export type TraderDecisionResult = {
  finalSignal?: string;
  compositeScore?: number;
  reason?: string;
  llmSummary?: string;
  fundamental?: FundamentalAgent | null;
  technical?: TechnicalAgent | null;
  sentiment?: SentimentAgent | null;
  risk?: RiskAgent | null;
  [key: string]: unknown;
};

/** OrchestratorPhaseStep；同步 steps[] 与 SSE workflow_step 共用 */
export type WorkflowStepRecord = {
  /** 与 stepName 同语义，如 AGENT_FUNDAMENTAL、AGGREGATE_SIGNALS */
  stepKey?: string;
  stepName?: string;
  workflowRunKey?: string;
  orderIndex?: number;
  status?: string;
  startedAt?: string;
  finishedAt?: string;
  durationMillis?: number;
  detail?: string;
  /** 该步骤 LLM system 提示（未调用为 null） */
  llmSystemPrompt?: string | null;
  /** 该步骤 LLM user 输入 */
  llmUserPrompt?: string | null;
  /** 该步骤 LLM 完整输出 */
  llmResponseText?: string | null;
  /** 后端若序列化为 snake_case */
  llm_system_prompt?: string | null;
  llm_user_prompt?: string | null;
  llm_response_text?: string | null;
  [key: string]: unknown;
};

/** 同步 GET /api/workflow/trader-decision 或 SSE 首包 workflow */
export type TraderDecisionWorkflowResult = {
  /** 单次运行 ID（主键）；与 runId 同值 */
  workflowRunKey?: string;
  /** 兼容字段，与 workflowRunKey 同值 */
  runId?: string;
  steps?: WorkflowStepRecord[];
  decision?: TraderDecisionResult | null;
  [key: string]: unknown;
};
