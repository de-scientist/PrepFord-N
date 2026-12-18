"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, FileText, AlertTriangle, ExternalLink, Loader2 } from "lucide-react";

export interface StudyDocumentItem {
  id: number | string;
  guid_id?: string;
  file_name?: string;
  fileName?: string;
  file_path?: string;
  filePath?: string;
  file_description?: string;
  fileDescription?: string;
  file_tag?: string;
  file_size?: number;
  type?: string;
  segment?: string;
  link?: string;
  created_at?: string;
}

export interface DocumentViewerModalProps {
  document: StudyDocumentItem | null;
  pathwayLabel: string;
  onClose: () => void;
}

function getFileExtension(urlOrName: string): string {
  const clean = urlOrName.split("?")[0].split("#")[0];
  const parts = clean.split(".");
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : "";
}

function isSafeViewerUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith("/api/media/")) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Protected Study Document Viewer modal.
 * Handles PDF, images, plain text, missing URLs, unsupported formats, and load errors
 * while never exposing raw private backend hosts or credentials.
 */
export function DocumentViewerModal({
  document: doc,
  pathwayLabel,
  onClose,
}: DocumentViewerModalProps) {
  const [loadState, setLoadState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const title = doc?.file_name ?? doc?.fileName ?? "Untitled Study Document";
  const description = doc?.file_description ?? doc?.fileDescription ?? "";
  const rawUrl = (doc?.file_path ?? doc?.filePath ?? doc?.link ?? "").trim();
  const safeUrl = isSafeViewerUrl(rawUrl) ? rawUrl : "";
  const ext = getFileExtension(safeUrl || title);
  const isPdf = ext === "pdf";
  const isImage = ["png", "jpg", "jpeg", "webp", "gif", "svg"].includes(ext);

  useEffect(() => {
    if (!doc) return;
    setLoadState(safeUrl && (isPdf || isImage) ? "loading" : "ready");
  }, [doc, safeUrl, isPdf, isImage]);

  useEffect(() => {
    if (!doc) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [doc, onClose]);

  if (!doc) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Document Viewer: ${title}`}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/65 p-3 md:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl dark:border dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="min-w-0">
            <span className="inline-block rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold uppercase text-teal-800">
              {pathwayLabel} Protected Resource
            </span>
            <h2 className="mt-0.5 truncate text-base font-extrabold text-slate-900">
              {title}
            </h2>
            {description && (
              <p className="truncate text-xs text-slate-500">{description}</p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {safeUrl && (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open
              </a>
            )}
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close document viewer"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="relative flex-1 overflow-auto bg-slate-50 p-4 min-h-[360px]">
          {!safeUrl ? (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center">
              <AlertTriangle className="h-10 w-10 text-amber-500" />
              <p className="mt-2 text-sm font-bold text-slate-800">
                Document source unavailable
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                This resource does not have a valid protected media URL or could not be verified for safe rendering.
              </p>
            </div>
          ) : loadState === "error" ? (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center">
              <AlertTriangle className="h-10 w-10 text-rose-500" />
              <p className="mt-2 text-sm font-bold text-slate-800">
                Unable to load document preview
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                The protected document could not be loaded. Verify your session is active or try opening it directly.
              </p>
            </div>
          ) : isPdf ? (
            <div className="relative h-[65vh] w-full">
              {loadState === "loading" && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-50/80">
                  <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
                </div>
              )}
              <iframe
                src={safeUrl}
                title={title}
                className="h-full w-full rounded-xl border border-slate-200 bg-white"
                onLoad={() => setLoadState("ready")}
                onError={() => setLoadState("error")}
              />
            </div>
          ) : isImage ? (
            <div className="flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={safeUrl}
                alt={title}
                className="max-h-[65vh] rounded-xl border border-slate-200 object-contain shadow-sm"
                onLoad={() => setLoadState("ready")}
                onError={() => setLoadState("error")}
              />
            </div>
          ) : (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center">
              <FileText className="h-10 w-10 text-slate-400" />
              <p className="mt-2 text-sm font-bold text-slate-800">
                Inline preview not supported for `.{ext || "file"}` files
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                Use the Open button above to download or view this protected resource in a new tab.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
