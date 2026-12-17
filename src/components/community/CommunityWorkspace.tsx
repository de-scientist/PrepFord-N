"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowBigDown,
  ArrowBigUp,
  Edit3,
  Flag,
  MessageSquare,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Star,
  Trash2,
  Users,
  WifiOff,
} from "lucide-react";
import { getFrontendDataService, pathwayFromSlug } from "@/lib/frontend-data/service";
import type { PathwaySlug } from "@/lib/frontend-data/types";
import type {
  CommunityAllowanceState,
  CommunityCategory,
  CommunityPost,
  CommunitySort,
} from "@/lib/community/types";
import {
  addCommunityReply,
  clearPendingCommunityOperations,
  createCommunityPost,
  deleteOwnedCommunityPost,
  editOwnedCommunityPost,
  getCommunityAllowance,
  listCommunityPosts,
  listPendingCommunityOperations,
  submitCommunityReport,
  toggleStarCommunityPost,
  voteCommunityPost,
} from "@/lib/community/service";
import { useOptionalPrepFordAi } from "@/components/ai/PrepFordAiContext";

const CATEGORIES: (CommunityCategory | "All")[] = [
  "All",
  "Clinical Judgment",
  "Pharmacology",
  "Exam Strategy",
  "Study Groups",
  "Case Discussions",
];

const PAGE_SIZE = 6;

export function CommunityWorkspace({ pathwaySlug }: { pathwaySlug: PathwaySlug }) {
  const pathway = pathwayFromSlug(pathwaySlug);
  const pathwayLabel = pathway === "NCLEX_RN" ? "NCLEX-RN" : "NCLEX-PN";
  const ai = useOptionalPrepFordAi();

  const [accountId, setAccountId] = useState("dev-learner");
  const [accountName, setAccountName] = useState("PrepFord Learner");
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [allowance, setAllowance] = useState<CommunityAllowanceState>(() =>
    getCommunityAllowance("dev-learner")
  );
  const [pendingCount, setPendingCount] = useState(0);
  const [isOffline, setIsOffline] = useState(false);

  const [category, setCategory] = useState<CommunityCategory | "All">("All");
  const [sort, setSort] = useState<CommunitySort>("latest");
  const [search, setSearch] = useState("");
  const [starredOnly, setStarredOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [showNewPost, setShowNewPost] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState<CommunityCategory>("Clinical Judgment");
  const [newBody, setNewBody] = useState("");
  const [replyText, setReplyText] = useState("");

  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");

  const [reportingPostId, setReportingPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [feedback, setFeedback] = useState<{ type: "error" | "info"; text: string } | null>(null);

  const refresh = useCallback(
    (uid = accountId) => {
      const list = listCommunityPosts(pathway, {
        category,
        search,
        sort,
        starredOnly,
      });
      setPosts(list);
      setAllowance(getCommunityAllowance(uid));
      setPendingCount(listPendingCommunityOperations(uid, pathway).length);
    },
    [accountId, pathway, category, search, sort, starredOnly]
  );

  useEffect(() => {
    let active = true;
    getFrontendDataService()
      .getActiveUser()
      .then((u) => {
        if (!active) return;
        const uid = u?.id || u?.email || `local_${pathway}`;
        setAccountId(uid);
        setAccountName(u?.fullName || "PrepFord Learner");
        refresh(uid);
      });
    return () => {
      active = false;
    };
  }, [pathway, refresh]);

  useEffect(() => {
    const updateOnline = () => setIsOffline(!navigator.onLine);
    updateOnline();
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  const selectedPost = useMemo(
    () => posts.find((p) => p.id === selectedPostId) ?? null,
    [posts, selectedPostId]
  );

  useEffect(() => {
    if (!ai) return;
    ai.setPageContext({
      route: `/dashboards/${pathwaySlug}/vista/community`,
      pageType: "community",
      pathway,
      community: selectedPost
        ? {
            category: selectedPost.category,
            postTitle: selectedPost.title,
            postBody: selectedPost.body,
            replyCount: selectedPost.replyCount,
          }
        : {
            category: category === "All" ? undefined : category,
          },
    });
  }, [ai, pathwaySlug, pathway, selectedPost, category]);

  const totalPages = Math.max(1, Math.ceil(posts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visiblePosts = posts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = createCommunityPost({
      pathway,
      category: newCategory,
      authorId: accountId,
      authorName: accountName,
      title: newTitle,
      body: newBody,
      isOffline,
    });
    setAllowance(res.allowance);
    if (!res.ok || !res.post) {
      setFeedback({ type: "error", text: res.error || "Unable to create post." });
      return;
    }
    setNewTitle("");
    setNewBody("");
    setShowNewPost(false);
    setSelectedPostId(res.post.id);
    setFeedback({
      type: "info",
      text: isOffline
        ? "Saved to your offline queue. Will sync when online."
        : "Discussion posted to your local pathway workspace.",
    });
    refresh();
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPostId) return;
    const res = editOwnedCommunityPost({
      pathway,
      postId: editingPostId,
      actorId: accountId,
      title: editTitle,
      body: editBody,
    });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error || "Could not update post." });
      return;
    }
    setEditingPostId(null);
    refresh();
  };

  const handleDeletePost = (postId: string) => {
    const res = deleteOwnedCommunityPost({ pathway, postId, actorId: accountId });
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error || "Could not delete post." });
      return;
    }
    if (selectedPostId === postId) setSelectedPostId(null);
    refresh();
  };

  const handleReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPost) return;
    const res = addCommunityReply({
      pathway,
      postId: selectedPost.id,
      authorId: accountId,
      authorName: accountName,
      body: replyText,
      isOffline,
    });
    setAllowance(res.allowance);
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error || "Could not post reply." });
      return;
    }
    setReplyText("");
    refresh();
  };

  const handleVote = (postId: string, direction: "up" | "down") => {
    const res = voteCommunityPost({ pathway, postId, actorId: accountId, direction });
    setAllowance(res.allowance);
    if (!res.ok) {
      setFeedback({ type: "error", text: res.error || "Unable to vote." });
      return;
    }
    refresh();
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingPostId || reportReason.trim().length < 5) {
      setFeedback({ type: "error", text: "Please provide a brief reason (5+ chars) for reporting." });
      return;
    }
    const res = submitCommunityReport({
      postId: reportingPostId,
      pathway,
      reason: reportReason.trim(),
      reporterId: accountId,
    });
    setAllowance(res.allowance);
    setReportingPostId(null);
    setReportReason("");
    setFeedback({
      type: "info",
      text: "Report recorded. Reporting does not consume your 10-interaction free allowance.",
    });
  };

  const handleSyncPending = () => {
    if (isOffline) return;
    clearPendingCommunityOperations(accountId, pathway);
    refresh();
    setFeedback({
      type: "info",
      text: "Pending offline operations processed into local session state (awaiting live backend community API).",
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
      {/* Header & Shared Allowance Banner */}
      <div className="rounded-2xl border border-[#D6E9E3] bg-[#F1F6F4] p-5 text-[#193B42] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0A6265] px-3 py-1 text-xs font-bold text-white">
              <Users className="h-3.5 w-3.5" />
              {pathwayLabel} Community
            </span>
            <h1 className="mt-2 text-2xl font-bold">{pathwayLabel} Peer Discussions</h1>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Pathway-isolated clinical discussions. Backend community API is pending integration; changes are saved locally in this preview.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="rounded-xl border border-[#C58B43]/50 bg-[#F5EDE2] px-3.5 py-2 text-right text-xs text-[#193B42] dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-100">
              <p className="font-bold">
                Free Allowance: {allowance.remaining} / {allowance.limit} remaining
              </p>
              <p className="text-[10px] opacity-80">
                Shared across RN & PN • Reports excluded • Client preview
              </p>
            </div>
            <div className="flex items-center gap-2">
              {isOffline && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
                  <WifiOff className="h-3 w-3" /> Offline Mode
                </span>
              )}
              {pendingCount > 0 && !isOffline && (
                <button
                  type="button"
                  onClick={handleSyncPending}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#0A6265] px-2.5 py-1 text-[11px] font-bold text-[#0A6265] hover:bg-[#D6E9E3]/50 cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" /> Sync {pendingCount} queued
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowNewPost((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A6265] px-4 py-2 text-xs font-bold text-white hover:bg-[#193B42] cursor-pointer"
              >
                <Plus className="h-4 w-4" /> New Discussion
              </button>
            </div>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            feedback.type === "error"
              ? "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
              : "border-[#D6E9E3] bg-[#D6E9E3]/50 text-[#193B42] dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200"
          }`}
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* New Post Form */}
      {showNewPost && (
        <form
          onSubmit={handleCreatePost}
          className="space-y-3 rounded-2xl border border-[#D6E9E3] bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="text-sm font-bold">Start a {pathwayLabel} Discussion</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Discussion title (4+ chars)"
              className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as CommunityCategory)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              {CATEGORIES.filter((c) => c !== "All").map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={4}
            value={newBody}
            onChange={(e) => setNewBody(e.target.value)}
            placeholder="Share your clinical question, rationale breakdown, or study strategy..."
            className="w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewPost(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A6265] px-4 py-2 text-xs font-bold text-white hover:bg-[#193B42] cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" /> Publish Post
            </button>
          </div>
        </form>
      )}

      {/* Search, Category & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setPage(1);
              }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                category === cat
                  ? "bg-[#0A6265] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-[#D6E9E3] dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search discussions..."
              className="rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as CommunitySort)}
            aria-label="Sort discussions"
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="latest">Latest</option>
            <option value="top">Top Voted</option>
            <option value="discussed">Most Discussed</option>
          </select>
          <button
            type="button"
            onClick={() => setStarredOnly((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
              starredOnly
                ? "border-[#C58B43] bg-[#F5EDE2] text-[#193B42]"
                : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            <Star className="h-3.5 w-3.5" /> Starred
          </button>
        </div>
      </div>

      {/* Main Split: Feed + Detail Thread */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {visiblePosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
              <Users className="mx-auto h-8 w-8 text-[#0A6265] opacity-70" />
              <p className="mt-2 text-sm font-bold">No {pathwayLabel} discussions yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Start the first clinical discussion for your pathway or adjust your filters.
              </p>
            </div>
          ) : (
            visiblePosts.map((post) => (
              <article
                key={post.id}
                className={`rounded-2xl border bg-white p-4 transition dark:bg-slate-900 ${
                  selectedPostId === post.id
                    ? "border-[#0A6265] ring-1 ring-[#0A6265]"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPostId(post.id)}
                    className="text-left cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      {post.pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F5EDE2] px-2 py-0.5 text-[10px] font-bold text-[#193B42]">
                          <Pin className="h-2.5 w-2.5" /> Pinned
                        </span>
                      )}
                      <span className="rounded-full bg-[#D6E9E3] px-2 py-0.5 text-[10px] font-bold text-[#193B42]">
                        {post.category}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {post.authorName} • {new Date(post.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-[#193B42] dark:text-white">
                      {post.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                      {post.body}
                    </p>
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleVote(post.id, "up")}
                      aria-label="Upvote"
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 cursor-pointer ${
                        post.userVote === "up"
                          ? "bg-[#0A6265] text-white"
                          : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      <ArrowBigUp className="h-3.5 w-3.5" /> {post.upvotes}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVote(post.id, "down")}
                      aria-label="Downvote"
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 cursor-pointer ${
                        post.userVote === "down"
                          ? "bg-rose-600 text-white"
                          : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      <ArrowBigDown className="h-3.5 w-3.5" /> {post.downvotes}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPostId(post.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> {post.replyCount}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        toggleStarCommunityPost(pathway, post.id);
                        refresh();
                      }}
                      aria-label="Star discussion"
                      className={`rounded-lg p-1.5 cursor-pointer ${
                        post.starred ? "text-[#C58B43]" : "text-slate-400 hover:text-slate-600"
                      }`}
                    >
                      <Star className="h-3.5 w-3.5" />
                    </button>
                    {post.authorId === accountId && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPostId(post.id);
                            setEditTitle(post.title);
                            setEditBody(post.body);
                          }}
                          aria-label="Edit post"
                          className="rounded-lg p-1.5 text-slate-500 hover:text-[#0A6265] cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          aria-label="Delete post"
                          className="rounded-lg p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setReportingPostId(post.id)}
                      aria-label="Report post"
                      className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Flag className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2 text-xs">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border px-3 py-1 disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <span>
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border px-3 py-1 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </div>

        {/* Detail / Thread Panel */}
        <div className="lg:col-span-5">
          {selectedPost ? (
            <div className="sticky top-20 space-y-4 rounded-2xl border border-[#D6E9E3] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-full bg-[#D6E9E3] px-2.5 py-0.5 text-[10px] font-bold text-[#193B42]">
                    {selectedPost.category}
                  </span>
                  <h2 className="mt-2 text-base font-bold">{selectedPost.title}</h2>
                  <p className="text-[11px] text-slate-500">
                    {selectedPost.authorName} •{" "}
                    {selectedPost.syncStatus === "pending-sync"
                      ? "Pending sync"
                      : "Local session"}
                  </p>
                </div>
                {ai && (
                  <button
                    type="button"
                    onClick={() =>
                      ai.openAi(
                        `Summarize this ${pathwayLabel} community discussion and explain the key nursing concepts.`
                      )
                    }
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0A6265] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#193B42] cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3" /> Ask AI
                  </button>
                )}
              </div>

              <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                {selectedPost.body}
              </p>

              <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Replies ({selectedPost.replies.length})
                </h3>
                <div className="mt-2 max-h-60 space-y-2 overflow-y-auto">
                  {selectedPost.replies.length === 0 ? (
                    <p className="text-xs text-slate-500">No replies yet. Be the first to respond.</p>
                  ) : (
                    selectedPost.replies.map((rep) => (
                      <div
                        key={rep.id}
                        className="rounded-xl bg-[#F1F6F4] p-2.5 text-xs dark:bg-slate-800"
                      >
                        <div className="flex items-center justify-between text-[10px] text-slate-500">
                          <span className="font-bold text-[#193B42] dark:text-slate-200">
                            {rep.authorName}
                          </span>
                          <span>{new Date(rep.createdAt).toLocaleTimeString()}</span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap">{rep.body}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleReply} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a clinical reply..."
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#0A6265] px-3 py-2 text-xs font-bold text-white hover:bg-[#193B42] cursor-pointer"
                  >
                    Reply
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              Select a discussion to view the thread and replies.
            </div>
          )}
        </div>
      </div>

      {/* Edit Post Modal */}
      {editingPostId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md space-y-3 rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900"
          >
            <h3 className="text-sm font-bold">Edit Discussion</h3>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <textarea
              rows={4}
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              className="w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingPostId(null)}
                className="rounded-xl border px-3 py-1.5 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#0A6265] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Report Modal */}
      {reportingPostId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleReportSubmit}
            className="w-full max-w-md space-y-3 rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900"
          >
            <h3 className="text-sm font-bold">Report Discussion</h3>
            <p className="text-xs text-slate-500">
              Reporting helps keep {pathwayLabel} Community safe and does not count toward your 10-interaction allowance.
            </p>
            <textarea
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Describe the concern..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportingPostId(null)}
                className="rounded-xl border px-3 py-1.5 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
