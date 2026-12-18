import type { NclexPathwayId } from "@/lib/frontend-data/types";
import { getFrontendDataService } from "@/lib/frontend-data/service";
import { resolvePrepFordAiLink } from "./routeRegistry";
import {
  createStudyReminder,
  rescheduleStudyPlanItem,
  saveStudyPlan,
} from "@/lib/services/learner/studyPlannerService";
import type { AiProposedAction } from "./types";

export interface ExecuteAiActionOptions {
  action: AiProposedAction;
  accountId: string;
  activePathway: NclexPathwayId;
  authenticated?: boolean;
  explicitlyApproved: boolean;
  executedActionIds: Set<string>;
  onNavigate?: (path: string) => void;
}

export interface ExecuteAiActionResult {
  ok: boolean;
  status: "executed" | "failed";
  message: string;
}

/**
 * Validates and executes an explicitly approved PrepFord AI action.
 * Enforces:
 * - Explicit user approval (never auto-executes)
 * - Account ownership & pathway isolation
 * - Duplicate execution prevention
 * - Safe payload validation
 */
export async function executeApprovedAiAction(
  opts: ExecuteAiActionOptions
): Promise<ExecuteAiActionResult> {
  const {
    action,
    accountId,
    activePathway,
    authenticated = true,
    explicitlyApproved,
    executedActionIds,
    onNavigate,
  } = opts;

  if (!explicitlyApproved) {
    return {
      ok: false,
      status: "failed",
      message: "Action requires explicit learner approval before execution.",
    };
  }

  if (!accountId || !accountId.trim()) {
    return {
      ok: false,
      status: "failed",
      message: "Authenticated learner account is required to apply changes.",
    };
  }

  if (action.pathway !== activePathway) {
    return {
      ok: false,
      status: "failed",
      message: "Cross-pathway action execution is not permitted.",
    };
  }

  if (executedActionIds.has(action.id) || action.status === "executed") {
    return {
      ok: false,
      status: "failed",
      message: "This action has already been executed.",
    };
  }

  executedActionIds.add(action.id);

  try {
    switch (action.type) {
      case "create_study_plan":
      case "update_study_plan": {
        const title =
          typeof action.payload.title === "string" && action.payload.title.trim()
            ? action.payload.title
            : action.title;
        const dailyTargetMinutes =
          typeof action.payload.dailyTargetMinutes === "number"
            ? action.payload.dailyTargetMinutes
            : 60;
        const items = Array.isArray(action.payload.items)
          ? (action.payload.items as Array<{
              title: string;
              subject?: string;
              scheduledDate: string;
              durationMinutes: number;
            }>)
          : [];

        const saved = saveStudyPlan(accountId, activePathway, {
          title,
          dailyTargetMinutes,
          items,
        });
        return {
          ok: true,
          status: "executed",
          message: `Study plan "${saved.title}" saved locally for your ${
            activePathway === "NCLEX_RN" ? "NCLEX-RN" : "NCLEX-PN"
          } workspace.`,
        };
      }

      case "reschedule_activity": {
        const newDate =
          typeof action.payload.newDate === "string" && action.payload.newDate.trim()
            ? action.payload.newDate
            : new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
        const itemTitle =
          typeof action.payload.itemTitle === "string"
            ? action.payload.itemTitle
            : undefined;
        const res = rescheduleStudyPlanItem(accountId, activePathway, {
          itemTitle,
          newDate,
        });
        return {
          ok: res.updated,
          status: res.updated ? "executed" : "failed",
          message: res.updated
            ? `Rescheduled activity in "${res.planTitle}" to ${newDate}.`
            : "No existing study plan found to reschedule. Create a study plan first.",
        };
      }

      case "generate_flashcards":
      case "save_flashcards": {
        const svc = getFrontendDataService();
        if (svc.isSimulated) {
          const deckTitle =
            typeof action.payload.deckTitle === "string" && action.payload.deckTitle.trim()
              ? action.payload.deckTitle.trim()
              : action.title;
          const clientNeedCode =
            typeof action.payload.clientNeedCode === "string" && action.payload.clientNeedCode.trim()
              ? action.payload.clientNeedCode.trim()
              : activePathway === "NCLEX_RN"
              ? "MOC"
              : "COC";
          const cards = Array.isArray(action.payload.cards)
            ? (action.payload.cards as Array<{ front?: string; back?: string }>)
            : [];

          const deck = await svc.createFlashcardDeck({
            pathway: activePathway,
            title: deckTitle,
            description: action.summary,
            clientNeedCode,
          });
          let addedCount = 0;
          for (const c of cards.slice(0, 15)) {
            if (typeof c.front === "string" && typeof c.back === "string" && c.front.trim() && c.back.trim()) {
              await svc.addFlashcard(deck.id, {
                front: c.front.trim(),
                back: c.back.trim(),
                clientNeedCode,
              });
              addedCount += 1;
            }
          }
          return {
            ok: true,
            status: "executed",
            message: `Saved flashcard deck "${deck.title}" with ${addedCount} card(s) to your local workspace.`,
          };
        }

        return {
          ok: false,
          status: "failed",
          message:
            "Flashcard backend persistence is not yet enabled on the live server. You can review these cards in your session.",
        };
      }

      case "create_reminder": {
        const title =
          typeof action.payload.title === "string" && action.payload.title.trim()
            ? action.payload.title
            : action.title;
        const dueAt =
          typeof action.payload.dueAt === "string" ? action.payload.dueAt : undefined;
        const reminder = createStudyReminder(accountId, activePathway, {
          title,
          dueAt,
        });
        return {
          ok: true,
          status: "executed",
          message: `Reminder "${reminder.title}" saved locally.`,
        };
      }

      case "navigate_resource": {
        const rawPath =
          typeof action.payload.path === "string" ? action.payload.path.trim() : "";
        const resolved = resolvePrepFordAiLink(rawPath, activePathway, {
          authenticated,
        });
        if (resolved.kind !== "internal") {
          const reasonMessage =
            resolved.kind === "blocked" && resolved.reason === "cross-pathway"
              ? "Cross-pathway navigation is not permitted."
              : resolved.kind === "blocked" && resolved.reason === "unauthenticated"
              ? "Sign in to access this protected PrepFord destination."
              : "Navigation target is not an authorized PrepFord destination.";
          return {
            ok: false,
            status: "failed",
            message: reasonMessage,
          };
        }
        onNavigate?.(resolved.href);
        return {
          ok: true,
          status: "executed",
          message: `Navigated to ${resolved.defaultLabel ?? resolved.href}.`,
        };
      }

      default:
        return {
          ok: false,
          status: "failed",
          message: "Unsupported action type.",
        };
    }
  } catch (err) {
    return {
      ok: false,
      status: "failed",
      message: err instanceof Error ? err.message : "Failed to execute approved action.",
    };
  }
}
