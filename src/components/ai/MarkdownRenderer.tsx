"use client";

import React, { useMemo } from "react";
import DOMPurify from "isomorphic-dompurify";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatInline(raw: string): string {
  let out = escapeHtml(raw);
  // Inline code
  out = out.replace(/`([^`]+)`/g, '<code class="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[12px] dark:bg-slate-700/80">$1</code>');
  // Bold + italic
  out = out.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  // Inline math $...$
  out = out.replace(/\$([^$\n]+)\$/g, '<span class="font-mono text-[12px] bg-slate-100 dark:bg-slate-800 px-1 rounded">$1</span>');
  // Accessible links (never expose raw /api/ routes as primary link text)
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g, (_m, label: string, href: string) => {
    const safeLabel = label.startsWith("/api/") ? "Open Resource" : label;
    const isExternal = href.startsWith("http://") || href.startsWith("https://");
    const targetAttrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
    return `<a href="${href}"${targetAttrs} class="underline decoration-[#0A6265] underline-offset-2 font-medium text-[#0A6265] dark:text-teal-300 hover:opacity-80">${safeLabel}</a>`;
  });
  return out;
}

function markdownToSafeHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const html: string[] = [];
  let inCodeBlock = false;
  let codeLines: string[] = [];
  let inUl = false;
  let inOl = false;
  let tableRows: string[][] = [];

  const flushLists = () => {
    if (inUl) {
      html.push("</ul>");
      inUl = false;
    }
    if (inOl) {
      html.push("</ol>");
      inOl = false;
    }
  };

  const flushTable = () => {
    if (tableRows.length === 0) return;
    const [header, ...body] = tableRows;
    const filteredBody = body.filter((row) => !row.every((cell) => /^:?-{2,}:?$/.test(cell.trim())));
    html.push('<div class="my-2 overflow-x-auto"><table class="w-full border-collapse text-xs">');
    if (header) {
      html.push("<thead><tr>");
      header.forEach((cell) => {
        html.push(`<th class="border border-slate-300 dark:border-slate-700 bg-[#D6E9E3]/60 dark:bg-slate-800 px-2 py-1 text-left font-semibold">${formatInline(cell.trim())}</th>`);
      });
      html.push("</tr></thead>");
    }
    if (filteredBody.length > 0) {
      html.push("<tbody>");
      filteredBody.forEach((row) => {
        html.push("<tr>");
        row.forEach((cell) => {
          html.push(`<td class="border border-slate-200 dark:border-slate-700 px-2 py-1">${formatInline(cell.trim())}</td>`);
        });
        html.push("</tr>");
      });
      html.push("</tbody>");
    }
    html.push("</table></div>");
    tableRows = [];
  };

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      flushLists();
      flushTable();
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeLines = [];
      } else {
        html.push(
          `<pre class="my-2 overflow-x-auto rounded-lg bg-[#193B42] p-3 text-xs text-[#F1F6F4]"><code>${escapeHtml(
            codeLines.join("\n")
          )}</code></pre>`
        );
        inCodeBlock = false;
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    // Table row
    if (line.trim().startsWith("|") && line.trim().endsWith("|")) {
      flushLists();
      const cells = line.trim().slice(1, -1).split("|");
      tableRows.push(cells);
      continue;
    } else {
      flushTable();
    }

    const trimmed = line.trim();
    if (!trimmed) {
      flushLists();
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      flushLists();
      const level = headingMatch[1].length;
      const cls =
        level === 1
          ? "mt-2 mb-1 text-base font-bold"
          : level === 2
          ? "mt-2 mb-1 text-sm font-bold"
          : "mt-1.5 mb-0.5 text-xs font-bold uppercase tracking-wide";
      html.push(`<h${level} class="${cls}">${formatInline(headingMatch[2])}</h${level}>`);
      continue;
    }

    const ulMatch = trimmed.match(/^[-*]\s+(.*)$/);
    if (ulMatch) {
      if (inOl) {
        html.push("</ol>");
        inOl = false;
      }
      if (!inUl) {
        html.push('<ul class="my-1.5 list-disc space-y-1 pl-5">');
        inUl = true;
      }
      html.push(`<li>${formatInline(ulMatch[1])}</li>`);
      continue;
    }

    const olMatch = trimmed.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      if (inUl) {
        html.push("</ul>");
        inUl = false;
      }
      if (!inOl) {
        html.push('<ol class="my-1.5 list-decimal space-y-1 pl-5">');
        inOl = true;
      }
      html.push(`<li>${formatInline(olMatch[1])}</li>`);
      continue;
    }

    flushLists();
    html.push(`<p class="my-1.5 leading-relaxed">${formatInline(trimmed)}</p>`);
  }

  flushLists();
  flushTable();
  if (inCodeBlock && codeLines.length > 0) {
    html.push(
      `<pre class="my-2 overflow-x-auto rounded-lg bg-[#193B42] p-3 text-xs text-[#F1F6F4]"><code>${escapeHtml(
        codeLines.join("\n")
      )}</code></pre>`
    );
  }

  return DOMPurify.sanitize(html.join("\n"), {
    ALLOWED_TAGS: [
      "p",
      "br",
      "strong",
      "em",
      "code",
      "pre",
      "h1",
      "h2",
      "h3",
      "h4",
      "ul",
      "ol",
      "li",
      "a",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
      "div",
      "span",
    ],
    ALLOWED_ATTR: ["href", "target", "rel", "class"],
  });
}

export function MarkdownRenderer({ content }: { content: string }) {
  const safeHtml = useMemo(() => markdownToSafeHtml(content), [content]);
  return (
    <div
      className="prose-sm max-w-none break-words text-[13px] leading-relaxed"
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}
