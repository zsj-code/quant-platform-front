import type { WorkflowStepRecord } from "@/features/trader-decision/types";

/** GET /quant-ai/api/trader-decisions/page 单条记录 */
export type TraderDecisionPageRecord = {
  id: string;
  workflowRunKey?: string;
  requestCodeRaw?: string;
  secCode?: string;
  sourceChannel?: string;
  status?: string;
  startedAt?: string;
  finishedAt?: string;
  decisionJson?: string | null;
  llmSummaryText?: string | null;
  errorMessage?: string | null;
  steps?: WorkflowStepRecord[] | null;
  [key: string]: unknown;
};
