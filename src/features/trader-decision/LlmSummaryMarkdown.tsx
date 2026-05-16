"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export function LlmSummaryMarkdown({ markdown }: { markdown: string }) {
  return (
    <div className="trader-decision-md">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
    </div>
  );
}
