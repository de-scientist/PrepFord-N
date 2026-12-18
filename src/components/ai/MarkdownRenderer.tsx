"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import type { NclexPathwayId } from "@/lib/frontend-data/types";
import { resolvePrepFordAiLink } from "@/lib/ai/routeRegistry";

export interface MarkdownRendererProps {
  content: string;
  pathway?: NclexPathwayId;
  authenticated?: boolean;
  onNavigate?: () => void;
}

const LINK_CLASS =
  "underline decoration-[#0A6265] underline-offset-2 font-medium text-[#0A6265] dark:text-teal-300 hover:opacity-80 break-words";

function stripTrailingPunctuation(token: string): { clean: string; trailing: string } {
  const match = token.match(/[.,;:!?)]+$/);
  if (!match) return { clean: token, trailing: "" };
  return {
    clean: token.slice(0, -match[0].length),
    trailing: match[0],
  };
}

function renderInlineMarkdown(
  text: string,
  keyPrefix: string,
  options: {
    pathway?: NclexPathwayId;
    authenticated?: boolean;
    onNavigate?: () => void;
  }
): React.ReactNode[] {
  // Tokenize inline code, markdown links, bare https/http URLs, bare internal /dashboards|/nclex-|/auth paths,
  // inline math $...$, bold (** or __), and italic (* or _)
  const tokenRegex =
    /(`[^`]+`|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s<>()]+|(?:^|(?<=[\s(]))\/(?:dashboards|nclex-rn|nclex-pn|auth)\/[^\s<>()]*|(?:^|(?<=[\s(]))\/(?:dashboards\/nclex-rn|dashboards\/nclex-pn|nclex-rn|nclex-pn)(?=[\s.,;:!?)]|$)|\$[^$\n]+\$|\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|_[^_\n]+_)/g;

  const parts = text.split(tokenRegex);
  const nodes: React.ReactNode[] = [];

  parts.forEach((part, idx) => {
    if (!part) return;
    const key = `${keyPrefix}-${idx}`;

    // Inline code
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[12px] dark:bg-slate-700/80"
        >
          {part.slice(1, -1)}
        </code>
      );
      return;
    }

    // Inline math $...$
    if (part.startsWith("$") && part.endsWith("$") && part.length >= 3) {
      nodes.push(
        <span
          key={key}
          className="rounded bg-slate-100 px-1 font-mono text-[12px] dark:bg-slate-800"
        >
          {part.slice(1, -1)}
        </span>
      );
      return;
    }

    // Markdown link [label](url)
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const rawLabel = linkMatch[1];
      const rawHref = linkMatch[2];
      const resolved = resolvePrepFordAiLink(rawHref, options.pathway, {
        authenticated: options.authenticated,
      });

      const labelNodes = renderInlineMarkdown(
        rawLabel.startsWith("/api/") ? "Open Resource" : rawLabel,
        `${key}-lbl`,
        options
      );

      if (resolved.kind === "internal") {
        const displayNodes =
          rawLabel.trim().startsWith("/") && resolved.defaultLabel
            ? resolved.defaultLabel
            : labelNodes;
        nodes.push(
          <Link
            key={key}
            href={resolved.href}
            onClick={() => options.onNavigate?.()}
            className={LINK_CLASS}
          >
            {displayNodes}
          </Link>
        );
      } else if (resolved.kind === "external") {
        nodes.push(
          <a
            key={key}
            href={resolved.href}
            target="_blank"
            rel="noopener noreferrer"
            className={LINK_CLASS}
          >
            {labelNodes}
          </a>
        );
      } else {
        // Blocked (unsafe, cross-pathway, unknown, or restricted): render safe plain text without link
        nodes.push(<span key={key}>{labelNodes}</span>);
      }
      return;
    }

    // Bare https:// or http:// URL
    if (/^https?:\/\//i.test(part)) {
      const { clean, trailing } = stripTrailingPunctuation(part);
      const resolved = resolvePrepFordAiLink(clean, options.pathway, {
        authenticated: options.authenticated,
      });
      if (resolved.kind === "internal") {
        nodes.push(
          <React.Fragment key={key}>
            <Link
              href={resolved.href}
              onClick={() => options.onNavigate?.()}
              className={LINK_CLASS}
            >
              {resolved.defaultLabel ?? resolved.href}
            </Link>
            {trailing}
          </React.Fragment>
        );
        return;
      }
      if (resolved.kind === "external") {
        nodes.push(
          <React.Fragment key={key}>
            <a
              href={resolved.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`${LINK_CLASS} break-all`}
            >
              {clean}
            </a>
            {trailing}
          </React.Fragment>
        );
        return;
      }
      nodes.push(<React.Fragment key={key}>{part}</React.Fragment>);
      return;
    }

    // Bare internal route reference (e.g., /dashboards/nclex-rn/vista/study/hub)
    if (part.startsWith("/") && !part.startsWith("//")) {
      const { clean, trailing } = stripTrailingPunctuation(part);
      const resolved = resolvePrepFordAiLink(clean, options.pathway, {
        authenticated: options.authenticated,
      });
      if (resolved.kind === "internal") {
        nodes.push(
          <React.Fragment key={key}>
            <Link
              href={resolved.href}
              onClick={() => options.onNavigate?.()}
              className={LINK_CLASS}
            >
              {resolved.defaultLabel ?? resolved.href}
            </Link>
            {trailing}
          </React.Fragment>
        );
        return;
      }
      nodes.push(<React.Fragment key={key}>{part}</React.Fragment>);
      return;
    }

    // Bold + italic ***text***
    if (part.startsWith("***") && part.endsWith("***") && part.length > 6) {
      nodes.push(
        <strong key={key} className="font-bold">
          <em className="italic">
            {renderInlineMarkdown(part.slice(3, -3), `${key}-bi`, options)}
          </em>
        </strong>
      );
      return;
    }

    // Bold **text** or __text__
    if (
      (part.startsWith("**") && part.endsWith("**") && part.length > 4) ||
      (part.startsWith("__") && part.endsWith("__") && part.length > 4)
    ) {
      nodes.push(
        <strong key={key} className="font-bold">
          {renderInlineMarkdown(part.slice(2, -2), `${key}-b`, options)}
        </strong>
      );
      return;
    }

    // Italic *text* or _text_
    if (
      (part.startsWith("*") && part.endsWith("*") && part.length > 2) ||
      (part.startsWith("_") && part.endsWith("_") && part.length > 2)
    ) {
      nodes.push(
        <em key={key} className="italic">
          {renderInlineMarkdown(part.slice(1, -1), `${key}-i`, options)}
        </em>
      );
      return;
    }

    nodes.push(<React.Fragment key={key}>{part}</React.Fragment>);
  });

  return nodes;
}

function isTableDividerRow(cells: string[]): boolean {
  return cells.every((cell) => /^:?-{2,}:?$/.test(cell.trim()));
}

export function MarkdownRenderer({
  content,
  pathway,
  authenticated = true,
  onNavigate,
}: MarkdownRendererProps) {
  const lines = useMemo(
    () => (content || "").replace(/\r\n/g, "\n").split("\n"),
    [content]
  );

  const inlineOpts = { pathway, authenticated, onNavigate };
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push(
        <pre
          key={`code-${i}`}
          className="my-2 overflow-x-auto rounded-lg bg-[#193B42] p-3 text-xs text-[#F1F6F4]"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      continue;
    }

    // Markdown table
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      const tableRows: string[][] = [];
      while (
        i < lines.length &&
        lines[i].trim().startsWith("|") &&
        lines[i].trim().endsWith("|")
      ) {
        tableRows.push(lines[i].trim().slice(1, -1).split("|"));
        i += 1;
      }
      const [header, ...body] = tableRows;
      const filteredBody = body.filter((row) => !isTableDividerRow(row));
      blocks.push(
        <div key={`table-${i}`} className="my-2 overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            {header && (
              <thead>
                <tr>
                  {header.map((cell, cIdx) => (
                    <th
                      key={`th-${cIdx}`}
                      className="border border-slate-300 bg-[#D6E9E3]/60 px-2 py-1 text-left font-semibold dark:border-slate-700 dark:bg-slate-800"
                    >
                      {renderInlineMarkdown(cell.trim(), `th-${i}-${cIdx}`, inlineOpts)}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            {filteredBody.length > 0 && (
              <tbody>
                {filteredBody.map((row, rIdx) => (
                  <tr key={`tr-${rIdx}`}>
                    {row.map((cell, cIdx) => (
                      <td
                        key={`td-${rIdx}-${cIdx}`}
                        className="border border-slate-200 px-2 py-1 dark:border-slate-700"
                      >
                        {renderInlineMarkdown(
                          cell.trim(),
                          `td-${i}-${rIdx}-${cIdx}`,
                          inlineOpts
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      );
      continue;
    }

    // Headings (# to ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const cls =
        level === 1
          ? "mt-2 mb-1 text-base font-bold"
          : level === 2
          ? "mt-2 mb-1 text-sm font-bold"
          : "mt-1.5 mb-0.5 text-xs font-bold uppercase tracking-wide";
      const headingContent = renderInlineMarkdown(
        headingMatch[2],
        `h-${i}`,
        inlineOpts
      );
      if (level === 1) {
        blocks.push(<h1 key={`h-${i}`} className={cls}>{headingContent}</h1>);
      } else if (level === 2) {
        blocks.push(<h2 key={`h-${i}`} className={cls}>{headingContent}</h2>);
      } else if (level === 3) {
        blocks.push(<h3 key={`h-${i}`} className={cls}>{headingContent}</h3>);
      } else {
        blocks.push(<h4 key={`h-${i}`} className={cls}>{headingContent}</h4>);
      }
      i += 1;
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-1.5 list-disc space-y-1 pl-5">
          {items.map((item, idx) => (
            <li key={`li-${idx}`}>
              {renderInlineMarkdown(item, `ul-${i}-${idx}`, inlineOpts)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="my-1.5 list-decimal space-y-1 pl-5">
          {items.map((item, idx) => (
            <li key={`oli-${idx}`}>
              {renderInlineMarkdown(item, `ol-${i}-${idx}`, inlineOpts)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph
    blocks.push(
      <p key={`p-${i}`} className="my-1.5 leading-relaxed">
        {renderInlineMarkdown(trimmed, `p-${i}`, inlineOpts)}
      </p>
    );
    i += 1;
  }

  return (
    <div className="prose-sm max-w-none break-words text-[13px] leading-relaxed">
      {blocks}
    </div>
  );
}
