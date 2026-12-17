/**
 * Compatibility adapter for legacy `/api/ai/chat` callers.
 * The canonical PrepFord AI route is `/api/ai-tutor/chat`.
 */
export { POST } from "@/app/api/ai-tutor/chat/route";
