"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Headset,
  Inbox,
  Loader2,
  Paperclip,
  Plus,
  RefreshCw,
  Search,
  Send,
  X,
} from "lucide-react";
import { getFrontendDataService } from "@/lib/frontend-data/service";
import type { NclexPathwayId } from "@/lib/frontend-data/types";
import { fetchRelativeSupportMessages } from "@/lib/services/auth/supportService";
import { renderSystemSessionHeaders } from "@/lib/services/partial/helper/systemSessionHeaders";
import {
  appendIssueSuggestion,
  loadSupportConversations,
  mapBackendSupportItem,
  sendSupportMessage,
  validateSupportAttachment,
} from "@/lib/support/service";
import type { SupportAttachment, SupportConversation } from "@/lib/support/types";
import { IssueSuggestions } from "./IssueSuggestions";

const INBOX_PAGE_SIZE = 8;

export function SupportMessagingView({
  pathway,
  variant = "inbox",
  onClosePanel,
}: {
  pathway: NclexPathwayId;
  variant?: "panel" | "inbox";
  onClosePanel?: () => void;
}) {
  const [accountId, setAccountId] = useState("dev-learner");
  const [accountEmail, setAccountEmail] = useState<string | undefined>(undefined);
  const [conversations, setConversations] = useState<SupportConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | "Open" | "Responded" | "Resolved">("All");
  const [page, setPage] = useState(1);

  const [draftsByConv, setDraftsByConv] = useState<Record<string, string>>({});
  const [attachments, setAttachments] = useState<SupportAttachment[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedText, setFailedText] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const svc = getFrontendDataService();
    const u = await svc.getActiveUser().catch(() => null);
    let uid = u?.id || u?.email || `local_${pathway}`;
    let email = u?.email;

    // In live mode, resolve authenticated learner identity from /api/auth/session
    if (!u) {
      const headers = renderSystemSessionHeaders() as Record<string, string>;
      if (headers["x-casto-line"] && headers["x-casto-badge"]) {
        const sessionRes = await fetch("/api/auth/session", {
          method: "GET",
          headers,
          cache: "no-store",
        }).catch(() => null);
        if (sessionRes && sessionRes.ok) {
          const sessionData = (await sessionRes.json().catch(() => null)) as {
            data?: { guidId?: string; id?: string | number; email?: string };
          } | null;
          if (sessionData?.data) {
            uid = String(sessionData.data.guidId || sessionData.data.id || uid);
            email = sessionData.data.email || email;
          }
        }
      }
    }

    setAccountId(uid);
    setAccountEmail(email);

    const localConvs = loadSupportConversations(uid, pathway);
    let merged = [...localConvs];

    // Retrieve live backend support conversations when authenticated
    try {
      const res = await fetchRelativeSupportMessages({ dynamicItems: 20 });
      const rawData = res?.data as unknown;
      const items = Array.isArray(rawData)
        ? rawData
        : rawData &&
          typeof rawData === "object" &&
          Array.isArray((rawData as { items?: unknown[] }).items)
        ? (rawData as { items: unknown[] }).items
        : [];
      if (items.length > 0) {
        const mapped = items.map((it) =>
          mapBackendSupportItem(it as Parameters<typeof mapBackendSupportItem>[0], uid, pathway)
        );
        const localOnly = localConvs.filter(
          (lc) => !mapped.some((mc) => mc.id === lc.id)
        );
        merged = [...mapped, ...localOnly];
      }
    } catch {
      if (!svc.isSimulated) {
        setError("Unable to reach the support server right now. Please refresh or sign in again.");
      }
    }

    setConversations(merged);
    setActiveId((prev) => prev ?? merged[0]?.id ?? null);
    setLoading(false);
  }, [pathway]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => {
      if (statusFilter !== "All" && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.text.toLowerCase().includes(q))
      );
    });
  }, [conversations, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredConversations.length / INBOX_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedConversations = filteredConversations.slice(
    (safePage - 1) * INBOX_PAGE_SIZE,
    safePage * INBOX_PAGE_SIZE
  );

  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? null;

  const draftKey = activeConversation?.id ?? "__new__";
  const currentDraft = draftsByConv[draftKey] ?? "";

  const setCurrentDraft = (val: string) => {
    setDraftsByConv((prev) => ({ ...prev, [draftKey]: val }));
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeConversation?.messages.length, activeId]);

  const handleSelectSuggestion = (suggestion: string) => {
    setCurrentDraft(appendIssueSuggestion(currentDraft, suggestion));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const files = Array.from(e.target.files ?? []);
    for (const file of files) {
      const check = validateSupportAttachment(file);
      if (!check.valid || !check.attachment) {
        setError(check.error || "Invalid attachment.");
        continue;
      }
      setAttachments((prev) => [...prev, check.attachment!].slice(0, 3));
    }
    e.target.value = "";
  };

  const handleSend = async (retryOverride?: string) => {
    const text = (retryOverride ?? currentDraft).trim();
    if (text.length < 3 || sending) {
      if (text.length < 3) setError("Please enter at least 3 characters.");
      return;
    }
    setError(null);
    setFailedText(null);
    setSending(true);

    try {
      const res = await sendSupportMessage({
        accountId,
        email: accountEmail,
        pathway,
        conversationId: activeConversation?.id ?? null,
        text,
        attachments,
      });

      setConversations((prev) => [
        res.conversation,
        ...prev.filter((c) => c.id !== res.conversation.id),
      ]);
      setActiveId(res.conversation.id);

      if (!res.ok) {
        setError(res.error || "Failed to send message.");
        setFailedText(text);
      } else {
        setCurrentDraft("");
        setAttachments([]);
        if (res.backendPersisted) {
          void loadAll();
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message.");
      setFailedText(text);
    } finally {
      setSending(false);
    }
  };

  const handleNewConversation = () => {
    setActiveId(null);
    setError(null);
  };

  return (
    <div
      className={`flex h-full flex-col bg-[#F1F6F4] text-[#193B42] dark:bg-[#0B1220] dark:text-slate-100 ${
        variant === "inbox"
          ? "rounded-2xl border border-[#D6E9E3] shadow-xs dark:border-slate-800"
          : ""
      }`}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-[#D6E9E3] bg-[#193B42] px-4 py-3 text-white dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Headset className="h-4 w-4 text-[#D6E9E3]" />
          <div>
            <h2 className="text-sm font-bold leading-tight">PrepFord Support</h2>
            <p className="text-[11px] text-[#D6E9E3]">
              {pathway === "NCLEX_RN" ? "NCLEX-RN" : "NCLEX-PN"} Learner Messaging
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleNewConversation}
            title="New conversation"
            className="inline-flex items-center gap-1 rounded-lg bg-[#0A6265] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-teal-700 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> New
          </button>
          {onClosePanel && (
            <button
              type="button"
              onClick={onClosePanel}
              aria-label="Close support panel"
              className="rounded-lg p-1.5 text-[#D6E9E3] hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div
        className={`flex flex-1 overflow-hidden ${
          variant === "inbox" ? "flex-col md:flex-row min-h-[520px]" : "flex-col"
        }`}
      >
        {/* Conversation List (full sidebar in inbox; compact selector in panel) */}
        {variant === "inbox" ? (
          <aside className="flex w-full flex-col border-b border-[#D6E9E3] bg-white md:w-72 md:border-b-0 md:border-r dark:border-slate-800 dark:bg-slate-900">
            <div className="space-y-2 border-b border-slate-100 p-3 dark:border-slate-800">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search conversations..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="flex gap-1 overflow-x-auto">
                {(["All", "Open", "Responded", "Resolved"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setStatusFilter(s);
                      setPage(1);
                    }}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                      statusFilter === s
                        ? "bg-[#0A6265] text-white"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto p-2">
              {loading ? (
                <div className="flex items-center justify-center py-8 text-xs text-slate-500">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading...
                </div>
              ) : pagedConversations.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  <Inbox className="mx-auto mb-1.5 h-6 w-6 opacity-50" />
                  No conversations yet.
                </div>
              ) : (
                pagedConversations.map((conv) => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setActiveId(conv.id)}
                    className={`w-full rounded-xl p-2.5 text-left transition cursor-pointer ${
                      conv.id === activeConversation?.id
                        ? "bg-[#D6E9E3] text-[#193B42] dark:bg-teal-900/50 dark:text-white"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold">{conv.title}</span>
                      <span className="shrink-0 rounded-full bg-[#F5EDE2] px-1.5 py-0.5 text-[9px] font-bold text-[#193B42]">
                        {conv.status}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] opacity-70">
                      {conv.messages[conv.messages.length - 1]?.text ?? ""}
                    </p>
                  </button>
                ))
              )}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-3 py-2 text-[11px] dark:border-slate-800">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <span>
                  {safePage}/{totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            )}
          </aside>
        ) : (
          conversations.length > 0 && (
            <div className="flex items-center gap-2 border-b border-[#D6E9E3] bg-white px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900">
              <label htmlFor="panel-conv-select" className="text-[11px] font-semibold text-slate-500">
                Thread:
              </label>
              <select
                id="panel-conv-select"
                value={activeConversation?.id ?? "__new__"}
                onChange={(e) =>
                  setActiveId(e.target.value === "__new__" ? null : e.target.value)
                }
                className="flex-1 truncate rounded-lg border border-slate-200 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="__new__">+ New Conversation</option>
                {conversations.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.status})
                  </option>
                ))}
              </select>
            </div>
          )
        )}

        {/* Thread & Composer */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {!activeConversation ? (
              <div className="rounded-2xl border border-[#D6E9E3] bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900">
                <p className="font-bold">Start a Support Conversation</p>
                <p className="mt-1 text-slate-600 dark:text-slate-300">
                  Select a quick issue suggestion below or type your message. Messages are saved in your session and forwarded when the live backend is connected.
                </p>
              </div>
            ) : (
              activeConversation.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === "learner" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs shadow-xs ${
                      msg.sender === "learner"
                        ? "bg-[#0A6265] text-white"
                        : "border border-[#D6E9E3] bg-white text-[#193B42] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    }`}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {msg.attachments.map((att) => (
                          <span
                            key={att.id}
                            className="rounded bg-black/15 px-1.5 py-0.5 text-[10px]"
                          >
                            {att.name}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-1 flex items-center justify-end gap-1.5 text-[10px] opacity-75">
                      <span>{new Date(msg.createdAt).toLocaleTimeString()}</span>
                      <span>•</span>
                      <span>
                        {msg.status === "failed"
                          ? "Failed"
                          : msg.backendPersisted
                          ? "Sent"
                          : "Saved locally"}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}

            {error && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 rounded-xl border border-rose-300 bg-rose-50 p-2.5 text-xs text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
              >
                <span className="flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {error}
                </span>
                {failedText && (
                  <button
                    type="button"
                    onClick={() => handleSend(failedText)}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-700 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" /> Retry
                  </button>
                )}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Issue Suggestions + Composer */}
          <div className="space-y-2.5 border-t border-[#D6E9E3] bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <IssueSuggestions onSelect={handleSelectSuggestion} />

            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {attachments.map((att) => (
                  <span
                    key={att.id}
                    className="inline-flex items-center gap-1 rounded-full bg-[#D6E9E3] px-2.5 py-0.5 text-[11px] font-semibold text-[#193B42]"
                  >
                    {att.name}
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                      }
                      aria-label={`Remove ${att.name}`}
                      className="cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-end gap-2"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.pdf,.txt"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Attach file (PNG, JPEG, WEBP, PDF, TXT up to 5MB)"
                aria-label="Attach file"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
              >
                <Paperclip className="h-4 w-4" />
              </button>
              <textarea
                rows={2}
                value={currentDraft}
                onChange={(e) => setCurrentDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Write a message to PrepFord Support..."
                aria-label="Support message composer"
                className="flex-1 resize-none rounded-xl border border-[#D6E9E3] bg-[#F1F6F4] px-3 py-2 text-xs text-[#193B42] focus:border-[#0A6265] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="submit"
                disabled={sending || currentDraft.trim().length < 3}
                aria-label="Send support message"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0A6265] text-white hover:bg-[#193B42] disabled:opacity-40 cursor-pointer"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
