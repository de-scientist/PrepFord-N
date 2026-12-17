import type { NclexPathwayId } from "@/lib/frontend-data/types";

export type AiRole = "user" | "assistant";

export type AiPageType =
  | "dashboard"
  | "assessment"
  | "performance"
  | "study-planner"
  | "qotd"
  | "flashcards"
  | "study-library"
  | "community"
  | "care-plan"
  | "support"
  | "general";

export type AiActionType =
  | "create_study_plan"
  | "update_study_plan"
  | "reschedule_activity"
  | "generate_flashcards"
  | "save_flashcards"
  | "create_reminder"
  | "navigate_resource";

export type AiActionStatus = "pending" | "approved" | "cancelled" | "executed" | "failed";

export interface AiProposedAction {
  id: string;
  type: AiActionType;
  title: string;
  summary: string;
  pathway: NclexPathwayId;
  payload: Record<string, unknown>;
  status: AiActionStatus;
  resultMessage?: string;
}

export interface AiPageContext {
  route: string;
  pageType: AiPageType;
  pathway: NclexPathwayId;
  subject?: string;
  topic?: string;
  assessment?: {
    mode?: "cat" | "rat" | "standalone";
    deliveryMode?: "assessment" | "tutor" | "review";
    submitted?: boolean;
    questionStem?: string;
    clientNeedCode?: string;
    selectedOptions?: string[];
    isCorrect?: boolean;
    rationale?: string;
  };
  performance?: {
    averageScore?: number | null;
    totalAttempts?: number;
    weakestClientNeeds?: string[];
    recentTrend?: string;
  };
  studyLibrary?: {
    domain?: string;
    resourceTitle?: string;
    resourceSummary?: string;
  };
  flashcards?: {
    activeDeckTitle?: string;
    dueCount?: number;
    weakTopics?: string[];
  };
  community?: {
    category?: string;
    postTitle?: string;
    postBody?: string;
    replyCount?: number;
  };
  carePlan?: {
    nursingDiagnosis?: string;
    assessmentSummary?: string;
    outcomes?: string[];
    interventions?: string[];
  };
  studyPlanner?: {
    activePlanTitle?: string;
    upcomingTasksCount?: number;
    dailyMinutes?: number;
  };
  qotd?: {
    questionStem?: string;
    clientNeedCode?: string;
    revealed?: boolean;
    rationale?: string;
  };
}

export interface AiChatMessage {
  id: string;
  role: AiRole;
  content: string;
  createdAt: string;
  proposedAction?: AiProposedAction;
  error?: boolean;
}

export interface AiConversation {
  id: string;
  accountId: string;
  pathway: NclexPathwayId;
  title: string;
  messages: AiChatMessage[];
  createdAt: string;
  updatedAt: string;
  persistenceMode: "local-session" | "backend";
}

export interface AiProviderRequest {
  systemInstruction: string;
  contents: { role: "user" | "model"; parts: { text: string }[] }[];
  temperature?: number;
  maxOutputTokens?: number;
}

export interface AiProviderResponse {
  text: string;
  model: string;
  finishReason?: string;
}

export interface PrepFordAiProvider {
  readonly providerName: string;
  generateContent(request: AiProviderRequest): Promise<AiProviderResponse>;
}
