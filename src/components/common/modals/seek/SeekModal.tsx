"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { Search, History, X, Loader2, AlertTriangle, ChevronLeft, ChevronRight, Sparkles, FileText, HelpCircle } from "lucide-react";

import { useCurrentSystemUser } from "@/lib/hooks/users/account/current/useCurrentSystemUser";
import {
    seekService,
    SEEK_GROUPS,
    type SeekItem,
    type SeekMode,
    type SeekResponse,
    type SeekScope,
    type SeekHistoryEntry,
    type SeekSuggestion,
} from "@/lib/services/seek/seekService";
import {
    PREPFORD_SEEK_THEME,
    SEEK_DEBOUNCE_MS as DEBOUNCE_MS,
    SEEK_LATEST_SENTINEL as LATEST_SENTINEL,
    SEEK_LATEST_WORDS as LATEST_WORDS,
    SEEK_MIN_RECORD_LENGTH as MIN_RECORD_LENGTH,
    SEEK_PER_PAGE as PER_PAGE,
    SEEK_SUGGEST_DEBOUNCE_MS as SUGGEST_DEBOUNCE_MS,
    SEEK_VALID_SCOPES as VALID_SCOPES,
    filterSeekItemsForActiveScope,
    scopeLabel,
    timeAgo,
    type SeekBrandTheme,
} from "@/components/search/seekBrandConfig";
import { SeekResultCard } from "@/components/search/SeekResultCard";

export default function SeekModal({
    open: rawOpen,
    isOpen,
    onClose,
    theme = PREPFORD_SEEK_THEME,
}: {
    open?: boolean;
    isOpen?: boolean;
    onClose: () => void;
    theme?: SeekBrandTheme;
}) {
    const open = Boolean(rawOpen ?? isOpen);
    const pathname = usePathname() ?? "";
    const activePathway: "NCLEX_RN" | "NCLEX_PN" | null = pathname.includes("nclex-pn")
        ? "NCLEX_PN"
        : pathname.includes("nclex-rn")
            ? "NCLEX_RN"
            : null;
    const { user, loading: userLoading } = useCurrentSystemUser();

    const [mounted, setMounted] = useState(false);
    const [query, setQuery] = useState("");
    const [mode, setMode] = useState<SeekMode>("core");
    const [scope, setScope] = useState<SeekScope>("program");
    const [page, setPage] = useState(1);

    const [data, setData] = useState<SeekResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [history, setHistory] = useState<SeekHistoryEntry[]>([]);
    const [advanced, setAdvanced] = useState(false);

    const [latest, setLatest] = useState<"exam" | "question" | null>(null);
    const [newDismissed, setNewDismissed] = useState(false);
    const isNewQuery = LATEST_WORDS.has(query.trim().toLowerCase().replace(/\s+/g, " "));
    const showNewModal = isNewQuery && !latest && !newDismissed;

    const [suggestions, setSuggestions] = useState<SeekSuggestion[]>([]);
    const [showSuggest, setShowSuggest] = useState(false);
    const suggestReq = useRef(0);

    const inputRef = useRef<HTMLInputElement>(null);
    const reqId = useRef(0);
    const lastKey = useRef("");
    const showNewRef = useRef(false);       // lets Esc close only the "new" prompt, not the whole modal
    showNewRef.current = showNewModal;

    useEffect(() => setMounted(true), []);

    // ── History ──
    const loadHistory = useCallback(async () => {
        const res = await seekService.history();
        setHistory(Array.isArray(res.data) ? res.data : []);
    }, []);

    const clearHistory = async () => {
        await seekService.clearHistory();
        setHistory([]);
    };

    // ── Open / close side effects ──
    useEffect(() => {
        if (!open) return;
        loadHistory();
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const t = setTimeout(() => inputRef.current?.focus(), 80);
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            if (showNewRef.current) { setNewDismissed(true); return; }
            onClose();
        };
        document.addEventListener("keydown", onKey);
        return () => {
            clearTimeout(t);
            setShowSuggest(false);
            setSuggestions([]);
            document.body.style.overflow = prev;
            document.removeEventListener("keydown", onKey);
        };
    }, [open, onClose, loadHistory]);

    // Search
    const run = useCallback(
        async (q: string, m: SeekMode, sc: SeekScope, pg: number, record: boolean) => {
            const id = ++reqId.current;
            lastKey.current = `${q}|${m}|${sc}|${pg}`;
            setLoading(true);
            setError(null);

            const res = await seekService.search({
                query: q,
                mode: m,
                scope: sc,
                page: pg,
                perPage: m === "distinct" ? PER_PAGE : m === "core" ? 10 : 20,
                record,
            });

            if (id !== reqId.current) return;

            if (res.error || !res.data) {
                setData(null);
                setError(res.error ?? "Search failed ⚓");
            } else {
                setData(res.data);
                if (record) loadHistory();
            }
            setLoading(false);
        },
        [loadHistory]
    );

    useEffect(() => {
        if (!open) return;
        const q = query.trim();

        if (!q) {
            reqId.current++;
            lastKey.current = "";
            setData(null);
            setError(null);
            setLoading(false);
            return;
        }

        // "new" → wait for the prompt answer instead of searching the word "new"
        if (showNewModal) {
            reqId.current++;
            lastKey.current = "";
            setData(null);
            setError(null);
            setLoading(false);
            return;
        }

        const effective = latest ? LATEST_SENTINEL : q;
        if (lastKey.current === `${effective}|${mode}|${scope}|${page}`) return;

        const t = setTimeout(
            () => run(effective, mode, scope, page, !latest && q.length >= MIN_RECORD_LENGTH),
            DEBOUNCE_MS
        );
        return () => clearTimeout(t);
    }, [open, query, mode, scope, page, latest, showNewModal, run]);

    // Suggestions
    useEffect(() => {
        const q = query.trim();
        if (!open || !q || !showSuggest) { setSuggestions([]); return; }
        const t = setTimeout(async () => {
            const id = ++suggestReq.current;
            const res = await seekService.suggest(q, 8);
            if (id !== suggestReq.current) return;
            setSuggestions(res.data?.suggestions ?? []);
        }, SUGGEST_DEBOUNCE_MS);
        return () => clearTimeout(t);
    }, [open, query, showSuggest]);

    // Handlers
    const resetToDefault = () => {
        setMode("core");              // 📝 Exams & Questions
        setScope("program");
        setLatest(null);
        setNewDismissed(false);
        setPage(1);
    };

    const changeMode = (m: SeekMode) => { setLatest(null); setMode(m); setPage(1); };
    const changeScope = (s: SeekScope) => { setLatest(null); setScope(s); setPage(1); };

    const changeQuery = (v: string) => {
        setQuery(v);
        setPage(1);
        const t = v.trim().toLowerCase().replace(/\s+/g, " ");

        if (!t) {                       // cleared / closed → back to the default search mode
            resetToDefault();
            setShowSuggest(false);
            setSuggestions([]);
            return;
        }

        setShowSuggest(true);
        if (!LATEST_WORDS.has(t)) {
            if (latest) { setMode("core"); setScope("program"); }   // left the "latest" view
            setLatest(null);
            setNewDismissed(false);
        }
    };

    const chooseLatest = (kind: "exam" | "question") => {
        setShowSuggest(false);
        setSuggestions([]);
        setLatest(kind);
        setMode("distinct");
        setScope(kind);
        setPage(1);
    };

    const submitNow = () => {
        const q = query.trim();
        if (!q || showNewModal) return;
        setShowSuggest(false);
        setSuggestions([]);
        run(latest ? LATEST_SENTINEL : q, mode, scope, page, !latest);
    };

    const pickSuggestion = (s: SeekSuggestion) => {
        setShowSuggest(false);
        setSuggestions([]);
        setLatest(null);
        setNewDismissed(false);
        if (s.scope && VALID_SCOPES.includes(s.scope as SeekScope)) {
            setMode("distinct");
            setScope(s.scope as SeekScope);
        }
        setPage(1);
        setQuery(s.text);
    };

    const refine = (s: SeekScope) => { setLatest(null); setMode("distinct"); setScope(s); setPage(1); };

    const pickHistory = (h: SeekHistoryEntry) => {
        setLatest(null);
        setNewDismissed(false);
        setMode(h.seekType === "distinct" ? "distinct" : "core");
        setScope(h.scope && VALID_SCOPES.includes(h.scope) ? h.scope : "program");
        setPage(1);
        setQuery(h.query);
    };

    // ── Derived ──
    const totals = data?.totals ?? {};
    const groups = SEEK_GROUPS
        .filter((g) => g.key !== null)
        .map((g) => ({
            ...g,
            rows: filterSeekItemsForActiveScope(
                ((data?.[g.key as keyof SeekResponse] as SeekItem[] | undefined) ?? []),
                activePathway
            ),
        }))
        .filter((g) => g.rows.length > 0);

    const hasQuery = query.trim().length > 0;
    const totalPages =
        mode === "distinct" && data?.skewTotal ? Math.max(1, Math.ceil(data.skewTotal / PER_PAGE)) : 1;

    if (!mounted || !open) return null;

    return createPortal(
        <div className="fixed inset-0 z-[9999]" role="dialog" aria-modal="true">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

            <div className="relative mx-auto mt-16 flex max-h-[calc(100vh-6rem)] w-[min(56rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 text-slate-900 shadow-2xl">
                {/* Header */}
                <div className={`border-b p-4 ${theme.headerBgClass}`}>
                    <div className="flex items-center gap-2">
                        <div className={`flex flex-1 items-center rounded-xl border border-slate-300 bg-white px-3 py-2 ${theme.focusBorderClass}`}>
                            <Search className="mr-2 h-4 w-4 shrink-0 text-slate-400" />
                            <input
                                ref={inputRef}
                                value={query}
                                onChange={(e) => changeQuery(e.target.value)}
                                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submitNow(); } }}
                                placeholder={`Search ${theme.brandName} exams, subjects, and questions…`}
                                className="w-full bg-transparent text-sm outline-none"
                            />
                            {query && (
                                <button type="button" onClick={() => changeQuery("")} aria-label="Clear">
                                    <X className="h-4 w-4 text-slate-400 hover:text-slate-700" />
                                </button>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => changeQuery("")}
                            title="Search history"
                            className="rounded-xl border border-slate-300 bg-white p-2.5 text-slate-600 hover:bg-slate-100"
                        >
                            <History className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close"
                            className="rounded-xl border border-slate-300 bg-white p-2.5 text-slate-600 hover:bg-red-100"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    {showSuggest && suggestions.length > 0 && (
                        <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                            {suggestions.map((s, i) => (
                                <button
                                    key={`${s.text}-${i}`}
                                    type="button"
                                    onClick={() => pickSuggestion(s)}
                                    className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm ${theme.secondaryHoverClass}`}
                                >
                                    <span className="truncate text-slate-800">
                                        {s.kind === "popular" ? "🔥" : "🔎"} {s.text}
                                    </span>
                                    {s.scope && (
                                        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                            {scopeLabel(s.scope)}
                                        </span>
                                    )}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="mt-1 flex justify-end">
                        <button
                            type="button"
                            onClick={() => setAdvanced((a) => !a)}
                            aria-expanded={advanced}
                            className="select-none px-1 py-0.5 text-[9px] font-medium text-slate-400 transition hover:text-slate-600"
                        >
                            advanced
                        </button>
                    </div>

                    {advanced && (
                        <div className="mt-3 flex flex-wrap gap-2">
                            {([
                                ["core", "📝 Exams & Questions"],
                                ["absolute", "🌐 Everywhere"],
                                ["distinct", "🎯 Specific item"],
                            ] as const).map(([m, label]) => (
                                <button
                                    key={m}
                                    type="button"
                                    onClick={() => changeMode(m)}
                                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${mode === m
                                        ? theme.activeChipClass
                                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                                        }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    )}

                    {advanced && mode === "distinct" && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                            {SEEK_GROUPS.map((g) => (
                                <button
                                    key={g.scope}
                                    type="button"
                                    onClick={() => changeScope(g.scope)}
                                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${scope === g.scope
                                        ? theme.accentBadgeClass
                                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                                        }`}
                                >
                                    {g.icon} {g.label}
                                </button>
                            ))}
                        </div>
                    )}

                    {data && hasQuery && (
                        <p className="mt-2 text-[11px] text-slate-600">
                            {data.skewTotal ?? 0} result(s) · {data.tookMs ?? 0} ms ·{" "}
                            {latest ? `latest ${scopeLabel(scope).toLowerCase()}` : mode === "distinct" ? scopeLabel(scope) : mode === "core" ? "exams & questions" : "everywhere"}
                        </p>
                    )}
                </div>

                {/* Body */}
                <div className="flex-1 space-y-5 overflow-y-auto p-4">
                    {!userLoading && !user && (
                        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                            Kindly Sign In for Better Search Experience
                        </div>
                    )}

                    {!hasQuery && (
                        <section>
                            <div className="mb-2 flex items-center justify-between">
                                <h2 className="text-sm font-bold text-slate-700">🕘 Recent Searches</h2>
                                {history.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={clearHistory}
                                        className="rounded-md px-2 py-0 text-xs font-semibold text-red-700 transition-colors hover:bg-green-100 hover:text-red-900 active:bg-red-100"
                                    >
                                        Clear all
                                    </button>
                                )}
                            </div>

                            {history.length === 0 ? (
                                <p className="py-8 text-center text-sm text-slate-500">No searches yet ⚓</p>
                            ) : (
                                <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
                                    {history.map((h, i) => (
                                        <button
                                            key={`${h.query}-${i}`}
                                            type="button"
                                            onClick={() => pickHistory(h)}
                                            className="flex w-full items-center justify-between gap-2 px-4 py-2 text-left hover:bg-slate-50"
                                        >
                                            <span className="truncate text-sm text-slate-800">🕘 {h.query}</span>
                                            <span className="whitespace-nowrap text-[11px] text-slate-500">
                                                {h.seekType === "distinct" ? `🎯 ${scopeLabel(h.scope ?? "program")}` : "🌐 Everywhere"} · {timeAgo(h.at)}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                    {hasQuery && loading && (
                        <p className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                            <Loader2 className="h-4 w-4 animate-spin" /> Searching . . . 🏌️‍♂️
                        </p>
                    )}

                    {hasQuery && !loading && error && (
                        <div className="flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                            {error}
                        </div>
                    )}

                    {hasQuery && !loading && !error && data && groups.map((g) => {
                        const total = totals[g.scope] ?? g.rows.length;
                        return (
                            <section key={g.scope}>
                                <div className="mb-2 flex items-center justify-between">
                                    <h2 className="text-sm font-bold text-slate-700">
                                        {g.icon} {g.label}{" "}
                                        <span className="ml-1 rounded-md bg-slate-200 px-2 py-0.5 text-[11px]">{total}</span>
                                    </h2>
                                    {data.seekType === "absolute" && total > g.rows.length && (
                                        <button
                                            type="button"
                                            onClick={() => refine(g.scope)}
                                            className={`text-xs font-semibold hover:underline ${theme.accentTextClass}`}
                                        >
                                            Show all in {g.label} →
                                        </button>
                                    )}
                                </div>
                                <div className={`grid gap-2 ${g.scope === "question" ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2"}`}>
                                    {g.rows.map((it) => (
                                        <SeekResultCard key={it.guidId} item={it} scope={g.scope} onActivate={onClose} theme={theme} />
                                    ))}
                                </div>
                            </section>
                        );
                    })}

                    {hasQuery && !loading && !error && data && groups.length === 0 && (
                        <div className="py-10 text-center">
                            <p className="text-sm text-slate-500">No Matches Found , Try Another Word ⚓</p>
                            {data.didYouMean && data.didYouMean.length > 0 && (
                                <p className="mt-2 text-xs text-slate-500">
                                    Did you mean:{" "}
                                    {data.didYouMean.map((s) => (
                                        <button
                                            key={s}
                                            type="button"
                                            onClick={() => changeQuery(s)}
                                            className={`mx-1 rounded-full border border-slate-300 px-2 py-0.5 ${theme.secondaryHoverClass}`}
                                        >
                                            {s}
                                        </button>
                                    ))}
                                </p>
                            )}
                        </div>
                    )}

                    {hasQuery && !loading && !error && mode === "distinct" && totalPages > 1 && (
                        <div className="flex items-center justify-center gap-3 pt-2">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                            >
                                <ChevronLeft className="h-3.5 w-3.5" /> Prev
                            </button>
                            <span className="text-xs text-slate-600">Page {page} of {totalPages}</span>
                            <button
                                type="button"
                                disabled={page >= totalPages}
                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
                            >
                                Next <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {showNewModal && (
                <div
                    className="absolute inset-0 z-20 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
                    onClick={() => setNewDismissed(true)}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Show the latest items"
                >
                    <style>{`@keyframes newpop{from{opacity:0;transform:translateY(12px) scale(.97)}to{opacity:1;transform:none}}`}</style>
                    <div
                        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl"
                        style={{ animation: "newpop .18s ease-out" }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <span className={`flex h-8 w-8 items-center justify-center rounded-full ${theme.accentBadgeClass}`}>
                                    <Sparkles className="h-4 w-4" />
                                </span>
                                <div>
                                    <h3 className="text-sm font-bold text-slate-800">Looking For What&apos;s New ?</h3>
                                    <p className="text-xs text-slate-500">Pick One and I&apos;ll show the Latest First.</p>
                                </div>
                            </div>
                            <button type="button" onClick={() => setNewDismissed(true)} aria-label="Close" className="text-slate-400 hover:text-slate-700">
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                autoFocus
                                onClick={() => chooseLatest("exam")}
                                className={`group flex flex-col items-start gap-1 rounded-xl border border-slate-200 p-3 text-left transition hover:shadow-md ${theme.secondaryHoverClass}`}
                            >
                                <FileText className={`h-5 w-5 ${theme.accentTextClass}`} />
                                <span className="text-sm font-semibold text-slate-800">New Exams</span>
                                <span className="text-[11px] text-slate-500">Newest First</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => chooseLatest("question")}
                                className={`group flex flex-col items-start gap-1 rounded-xl border border-slate-200 p-3 text-left transition hover:shadow-md ${theme.secondaryHoverClass}`}
                            >
                                <HelpCircle className={`h-5 w-5 ${theme.accentTextClass}`} />
                                <span className="text-sm font-semibold text-slate-800">New Questions</span>
                                <span className="text-[11px] text-slate-500">Newest First</span>
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={() => setNewDismissed(true)}
                            className={`mt-3 w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-3 text-center text-sm font-bold text-slate-700 transition active:scale-[0.98] ${theme.secondaryHoverClass}`}
                        >
                            No, Just Search For “{query.trim()}”
                        </button>
                    </div>
                </div>
            )}
        </div>,
        document.body
    );
}