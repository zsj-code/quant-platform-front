export type ResearchStopRequest = {
  sessionId: string;
  runId?: string;
};

export type ResearchStopResponse = {
  stopped: boolean;
  sessionId: string;
  runId?: string;
};

export class ResearchStopError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "ResearchStopError";
  }
}

export async function stopResearchChat(
  body: ResearchStopRequest
): Promise<ResearchStopResponse> {
  const res = await fetch("/api/agent/research/stop", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  let parsed: unknown = null;
  const text = await res.text();
  if (text.trim()) {
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    const msg =
      parsed && typeof parsed === "object" && parsed !== null && "message" in parsed
        ? String((parsed as { message?: unknown }).message ?? "")
        : text.trim();
    throw new ResearchStopError(msg || `停止失败 HTTP ${res.status}`, res.status);
  }

  if (parsed && typeof parsed === "object" && parsed !== null && "stopped" in parsed) {
    return parsed as ResearchStopResponse;
  }

  return { stopped: true, sessionId: body.sessionId, runId: body.runId };
}
