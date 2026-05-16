"use client";

import { StopOutlined, CopyOutlined, ReloadOutlined } from "@ant-design/icons";
import {
  Alert,
  Button,
  Card,
  Flex,
  Input,
  Select,
  Space,
  Spin,
  Typography,
  theme,
} from "antd";
import { useCallback, useEffect, useRef, useState, type UIEvent } from "react";
import { getStocksPage } from "@/features/stocks/api";
import { ResearchStopError, stopResearchChat } from "./api";
import { LlmSummaryMarkdown } from "./LlmSummaryMarkdown";

const STOCK_PAGE_SIZE = 10;

type StockPagingMeta = {
  keyword: string;
  nextPage: number;
  total: number;
  loaded: number;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  failed?: boolean;
  errorMessage?: string;
};

type OpenStreamOptions = {
  resetTurns: boolean;
  /** 重试：保留用户提问，移除失败回答后重新流式生成 */
  retry?: boolean;
  removeAssistantId?: string;
};

function newChatMessageId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `chat_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  }
}

/** SSE meta 事件 data 为 JSON，提取 runId 供 stop 接口使用 */
function parseSseMetaRunId(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  try {
    const o = JSON.parse(s) as unknown;
    if (!o || typeof o !== "object" || Array.isArray(o)) return null;
    const runId = (o as { runId?: unknown }).runId;
    return typeof runId === "string" && runId.trim() ? runId.trim() : null;
  } catch {
    return null;
  }
}

/** SSE delta 事件 data 为 JSON，仅拼接其中的 content 字段 */
function parseChatSseDeltaContent(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  try {
    const o = JSON.parse(s) as unknown;
    if (!o || typeof o !== "object" || Array.isArray(o)) return null;
    const content = (o as { content?: unknown }).content;
    return typeof content === "string" ? content : null;
  } catch {
    return null;
  }
}

export default function TraderDecisionClient() {
  const { token } = theme.useToken();
  const [codeInput, setCodeInput] = useState("");
  const [stockOptions, setStockOptions] = useState<{ label: string; value: string }[]>([]);
  const [stockSearchLoading, setStockSearchLoading] = useState(false);
  const [stockLoadingMore, setStockLoadingMore] = useState(false);
  const stockSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stockFetchLockRef = useRef(false);
  const stockRequestIdRef = useRef(0);
  const lastStockSearchKeywordRef = useRef("");
  const stockPagingRef = useRef<StockPagingMeta>({
    keyword: "",
    nextPage: 1,
    total: 0,
    loaded: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  /** 首轮流式结束后展示 message 输入，用于后续多轮对话 */
  const [showMessageInput, setShowMessageInput] = useState(false);
  const [message, setMessage] = useState("");
  const [sessionId, setSessionId] = useState<string>(() => {
    try {
      return crypto.randomUUID();
    } catch {
      return `session_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    }
  });
  const esRef = useRef<EventSource | null>(null);
  const runIdRef = useRef<string | null>(null);
  const [stopping, setStopping] = useState(false);

  const stopStreamLocal = useCallback(() => {
    esRef.current?.close();
    esRef.current = null;
    setLoading(false);
  }, []);

  const stopGeneration = useCallback(async () => {
    const sid = sessionId.trim();
    if (!sid) return;

    setStopping(true);
    try {
      const body: { sessionId: string; runId?: string } = { sessionId: sid };
      const runId = runIdRef.current?.trim();
      if (runId) body.runId = runId;
      await stopResearchChat(body);
    } catch (e) {
      if (e instanceof ResearchStopError) {
        if (e.status !== 404) {
          setError(e.message || "停止失败");
        }
      } else {
        setError("停止请求失败");
      }
    } finally {
      runIdRef.current = null;
      stopStreamLocal();
      setShowMessageInput(true);
      setStopping(false);
    }
  }, [sessionId, stopStreamLocal]);

  useEffect(() => () => stopStreamLocal(), [stopStreamLocal]);

  const fetchStockPage = useCallback(async (keyword: string, page: number, append: boolean) => {
    if (stockFetchLockRef.current) return;

    if (append) {
      const m = stockPagingRef.current;
      if (m.total > 0 && m.loaded >= m.total) return;
      if (page !== m.nextPage || page < 2) return;
    } else {
      stockRequestIdRef.current += 1;
      stockPagingRef.current = {
        keyword: keyword.trim(),
        nextPage: 1,
        total: 0,
        loaded: 0,
      };
    }

    const myId = stockRequestIdRef.current;
    stockFetchLockRef.current = true;
    if (!append) setStockSearchLoading(true);
    else setStockLoadingMore(true);

    try {
      const data = await getStocksPage({
        keyword: keyword.trim(),
        current: page,
        size: STOCK_PAGE_SIZE,
      });
      if (myId !== stockRequestIdRef.current) return;

      const chunk = data.records.map((s) => ({
        label: `${s.name}（${s.code}${s.symbol ? ` / ${s.symbol}` : ""}）`,
        value: String(s.code).trim(),
        disabled: s.isDelisted === "DELISTED",
      }));

      setStockOptions((prev) => {
        let next: { label: string; value: string }[];
        if (!append) {
          next = chunk;
        } else {
          const seen = new Set(prev.map((o) => o.value));
          next = [...prev];
          for (const o of chunk) {
            if (!seen.has(o.value)) {
              seen.add(o.value);
              next.push(o);
            }
          }
        }

        let total = data.total;
        if (append && chunk.length === 0 && next.length < total) {
          total = next.length;
        }

        stockPagingRef.current = {
          keyword: keyword.trim(),
          nextPage: data.current + 1,
          total,
          loaded: next.length,
        };

        if (!append) {
          lastStockSearchKeywordRef.current = keyword.trim();
        }

        return next;
      });
    } catch {
      if (!append && myId === stockRequestIdRef.current) {
        setStockOptions([]);
        stockPagingRef.current = {
          keyword: keyword.trim(),
          nextPage: 1,
          total: 0,
          loaded: 0,
        };
      }
    } finally {
      stockFetchLockRef.current = false;
      if (!append) setStockSearchLoading(false);
      else setStockLoadingMore(false);
    }
  }, []);

  const scheduleStockSearch = useCallback(
    (keyword: string) => {
      if (stockSearchTimerRef.current) clearTimeout(stockSearchTimerRef.current);
      stockSearchTimerRef.current = setTimeout(() => {
        stockSearchTimerRef.current = null;
        void fetchStockPage(keyword, 1, false);
      }, 300);
    },
    [fetchStockPage]
  );

  const onStockPopupScroll = useCallback(
    (e: UIEvent<HTMLDivElement>) => {
      const el = e.target as HTMLDivElement;
      if (stockSearchLoading || stockLoadingMore) return;
      const { loaded, total, nextPage } = stockPagingRef.current;
      if (total > 0 && loaded >= total) return;
      if (el.scrollHeight - el.scrollTop - el.clientHeight > 16) return;
      const kw = stockPagingRef.current.keyword;
      void fetchStockPage(kw, nextPage, true);
    },
    [fetchStockPage, stockLoadingMore, stockSearchLoading]
  );

  useEffect(() => {
    void fetchStockPage("", 1, false);
    return () => {
      if (stockSearchTimerRef.current) clearTimeout(stockSearchTimerRef.current);
    };
  }, [fetchStockPage]);

  const resetConversation = useCallback(() => {
    runIdRef.current = null;
    setError(null);
    setMessages([]);
    setMessage("");
    setShowMessageInput(false);
  }, []);

  const onStockSelectChange = useCallback(
    (v: string | null) => {
      const next = (v ?? "").trim();
      setCodeInput(next);
      if (!next) {
        if (stockSearchTimerRef.current) {
          clearTimeout(stockSearchTimerRef.current);
          stockSearchTimerRef.current = null;
        }
        stopStreamLocal();
        resetConversation();
      }
    },
    [resetConversation, stopStreamLocal]
  );

  const markLastAssistantFailed = useCallback((errorMsg: string) => {
    setMessages((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i >= 0; i--) {
        const item = next[i]!;
        if (item.role === "assistant") {
          next[i] = {
            ...item,
            failed: true,
            errorMessage: errorMsg,
          };
          return next;
        }
      }
      return next;
    });
  }, []);

  const handleStreamFailure = useCallback(
    (errorMsg: string) => {
      markLastAssistantFailed(errorMsg);
      setError(errorMsg);
      runIdRef.current = null;
      stopStreamLocal();
      setShowMessageInput(true);
    },
    [markLastAssistantFailed, stopStreamLocal]
  );

  const openStream = useCallback(
    (userMessage: string | null, options: OpenStreamOptions) => {
      const sid = sessionId.trim();
      const code = codeInput.trim();
      const msg = (userMessage ?? "").trim();

      if (!code) {
        setError("请选择证券");
        return;
      }
      if (!options.resetTurns && !options.retry && !msg) {
        setError("请输入提问内容");
        return;
      }
      if (options.retry && !options.resetTurns && !msg) {
        setError("无法重试：缺少提问内容");
        return;
      }

      stopStreamLocal();
      runIdRef.current = null;
      setError(null);
      setLoading(true);
      if (options.resetTurns) {
        setShowMessageInput(false);
        setMessage("");
        setMessages([{ id: newChatMessageId(), role: "assistant", content: "" }]);
      } else if (options.retry && options.removeAssistantId) {
        setMessage("");
        setMessages((prev) => {
          const idx = prev.findIndex((m) => m.id === options.removeAssistantId);
          const trimmed = idx >= 0 ? prev.slice(0, idx) : prev;
          return [...trimmed, { id: newChatMessageId(), role: "assistant", content: "" }];
        });
      } else {
        setMessage("");
        setMessages((prev) => [
          ...prev,
          { id: newChatMessageId(), role: "user", content: msg },
          { id: newChatMessageId(), role: "assistant", content: "" },
        ]);
      }

      const url =
        `/api/agent/research/chat-sse?sessionId=${encodeURIComponent(sid)}` +
        `&code=${encodeURIComponent(code)}` +
        (msg ? `&message=${encodeURIComponent(msg)}` : "");

      const es = new EventSource(url);
      esRef.current = es;

      es.addEventListener("meta", (ev: MessageEvent) => {
        const runId = parseSseMetaRunId(String(ev.data ?? ""));
        if (runId) runIdRef.current = runId;
      });

      es.addEventListener("delta", (ev: MessageEvent) => {
        const content = parseChatSseDeltaContent(String(ev.data ?? ""));
        if (content == null || content === "") return;
        setMessages((prev) => {
          if (prev.length === 0) return prev;
          const next = [...prev];
          for (let i = next.length - 1; i >= 0; i--) {
            const item = next[i]!;
            if (item.role === "assistant") {
              next[i] = { ...item, content: item.content + content };
              return next;
            }
          }
          return prev;
        });
      });

      es.addEventListener("done", () => {
        runIdRef.current = null;
        stopStreamLocal();
        setShowMessageInput(true);
      });

      es.addEventListener("error", (ev: MessageEvent) => {
        const msg0 = String(ev.data ?? "").trim();
        handleStreamFailure(msg0 || "服务端错误事件");
      });

      es.onerror = () => {
        handleStreamFailure("连接中断或服务器关闭（请检查后端与代理）");
      };
    },
    [codeInput, handleStreamFailure, sessionId, stopStreamLocal]
  );

  const startFirstSend = useCallback(() => {
    openStream(null, { resetTurns: true });
  }, [openStream]);

  const startFollowUpSend = useCallback(() => {
    openStream(message, { resetTurns: false });
  }, [message, openStream]);

  const retryAtAssistant = useCallback(
    (assistantId: string) => {
      const idx = messages.findIndex((m) => m.id === assistantId);
      if (idx < 0) return;
      const target = messages[idx];
      if (target?.role !== "assistant" || !target.failed) return;

      setError(null);

      if (idx === 0) {
        openStream(null, { resetTurns: true });
        return;
      }

      const userMsg =
        idx > 0 && messages[idx - 1]?.role === "user" ? messages[idx - 1]!.content.trim() : "";
      if (!userMsg) {
        setError("无法重试：缺少提问内容");
        return;
      }

      openStream(userMsg, {
        resetTurns: false,
        retry: true,
        removeAssistantId: assistantId,
      });
    },
    [messages, openStream]
  );

  const cardHeadStyle = {
    borderBottom: `1px solid ${token.colorBorderSecondary}`,
  };

  return (
    <Space orientation="vertical" size={24} style={{ width: "100%" }}>
      <Card
        size="small"
        styles={{ header: { display: "none" }, body: { paddingTop: token.paddingMD } }}
      >
        <Flex vertical gap={16}>
          <div
            style={{
              padding: token.paddingMD,
              background: token.colorFillAlter,
              border: `1px solid ${token.colorBorderSecondary}`,
              borderRadius: token.borderRadiusLG,
            }}
          >
            <Flex wrap="wrap" gap={12} align="center">
              <Typography.Text strong style={{ whiteSpace: "nowrap" }}>
                证券
              </Typography.Text>
              <Select
                showSearch
                allowClear
                aria-label="搜索并选择证券"
                placeholder="名称或代码模糊搜索"
                filterOption={false}
                loading={stockSearchLoading}
                options={stockOptions}
                value={codeInput.trim() || undefined}
                onChange={onStockSelectChange}
                onSearch={scheduleStockSearch}
                onOpenChange={(open) => {
                  if (open && stockOptions.length === 0) {
                    void fetchStockPage(lastStockSearchKeywordRef.current, 1, false);
                  }
                }}
                onPopupScroll={onStockPopupScroll}
                listHeight={320}
                notFoundContent={stockSearchLoading ? <Spin size="small" /> : null}
                popupRender={(menu) => (
                  <>
                    {menu}
                    {stockLoadingMore ? (
                      <div
                        style={{
                          padding: token.paddingXS,
                          textAlign: "center",
                          borderTop: `1px solid ${token.colorBorderSecondary}`,
                        }}
                      >
                        <Spin size="small" />
                      </div>
                    ) : null}
                  </>
                )}
                style={{ minWidth: 280, width: 360 }}
              />
              <Button
                type="primary"
                loading={loading}
                onClick={startFirstSend}
                disabled={!codeInput.trim() || loading}
              >
                发送
              </Button>
              <Button
                icon={<StopOutlined />}
                disabled={!loading || stopping}
                loading={stopping}
                onClick={() => void stopGeneration()}
              >
                停止生成
              </Button>
              <Button
                disabled={loading}
                onClick={() => {
                  stopStreamLocal();
                  resetConversation();
                  try {
                    setSessionId(crypto.randomUUID());
                  } catch {
                    setSessionId(`session_${Date.now()}_${Math.random().toString(16).slice(2)}`);
                  }
                }}
              >
                新会话
              </Button>
            </Flex>
          </div>

          {error ? (
            <Alert type="error" message={error} showIcon closable onClose={() => setError(null)} />
          ) : null}

          <div style={{ minWidth: 0 }}>
              <Spin
                spinning={
                  loading &&
                  (messages.length === 0 ||
                    !messages.some((m) => m.role === "assistant" && m.content.trim())) &&
                  !error
                }
              >
                <Flex vertical gap={16}>
                  {messages.length === 0 ? (
                    <Card
                      size="small"
                      title="回答"
                      styles={{
                        header: cardHeadStyle,
                        body: { background: token.colorBgContainer },
                      }}
                    >
                      <Typography.Paragraph style={{ marginBottom: 0 }} type="secondary">
                        {loading ? "等待模型输出…" : "—"}
                      </Typography.Paragraph>
                    </Card>
                  ) : (
                    messages.map((item, index) => {
                      const isLast = index === messages.length - 1;
                      const isStreamingAssistant =
                        loading &&
                        isLast &&
                        item.role === "assistant" &&
                        !item.content.trim() &&
                        !item.failed;

                      if (item.role === "user") {
                        return (
                          <Card
                            key={item.id}
                            size="small"
                            title="用户提问"
                            styles={{
                              header: cardHeadStyle,
                              body: { background: token.colorBgContainer },
                            }}
                          >
                            <Typography.Paragraph style={{ marginBottom: 0, whiteSpace: "pre-wrap" }}>
                              {item.content}
                            </Typography.Paragraph>
                          </Card>
                        );
                      }

                      const assistantIndex =
                        messages.slice(0, index + 1).filter((m) => m.role === "assistant").length;

                      return (
                        <Card
                          key={item.id}
                          size="small"
                          title={assistantIndex === 1 ? "回答" : `回答 · 第 ${assistantIndex} 轮`}
                          styles={{
                            header: cardHeadStyle,
                            body: { background: token.colorBgContainer },
                          }}
                          extra={
                            item.content.trim() ? (
                              <Button
                                size="small"
                                type="link"
                                icon={<CopyOutlined />}
                                onClick={() => navigator.clipboard.writeText(item.content.trim())}
                              >
                                复制原文
                              </Button>
                            ) : null
                          }
                        >
                          {item.failed ? (
                            <Flex vertical gap={8}>
                              <Alert
                                type="error"
                                showIcon
                                message={item.errorMessage ?? "生成失败"}
                              />
                              <Button
                                type="primary"
                                size="small"
                                icon={<ReloadOutlined />}
                                disabled={loading}
                                onClick={() => retryAtAssistant(item.id)}
                                style={{ alignSelf: "flex-start" }}
                              >
                                重试
                              </Button>
                            </Flex>
                          ) : item.content.trim() ? (
                            <LlmSummaryMarkdown markdown={item.content} />
                          ) : (
                            <Typography.Paragraph style={{ marginBottom: 0 }} type="secondary">
                              {isStreamingAssistant ? "等待模型输出…" : "—"}
                            </Typography.Paragraph>
                          )}
                        </Card>
                      );
                    })
                  )}

                  {showMessageInput ? (
                    <Card
                      size="small"
                      title="用户提问"
                      styles={{
                        header: cardHeadStyle,
                        body: { background: token.colorBgContainer },
                      }}
                    >
                      <Flex vertical gap={8}>
                        <Input.TextArea
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          placeholder="继续提问…"
                          autoSize={{ minRows: 2, maxRows: 6 }}
                          disabled={loading}
                          onPressEnter={(e) => {
                            if (e.shiftKey) return;
                            e.preventDefault();
                            if (!loading && message.trim()) startFollowUpSend();
                          }}
                        />
                        <Flex justify="flex-end">
                          <Button
                            type="primary"
                            loading={loading}
                            disabled={!message.trim() || !codeInput.trim()}
                            onClick={startFollowUpSend}
                          >
                            发送
                          </Button>
                        </Flex>
                      </Flex>
                    </Card>
                  ) : null}
                </Flex>
              </Spin>
          </div>
        </Flex>
      </Card>
    </Space>
  );
}
