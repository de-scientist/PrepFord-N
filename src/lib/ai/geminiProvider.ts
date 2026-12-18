import "server-only";
import type { AiProviderRequest, AiProviderResponse, PrepFordAiProvider } from "./types";

const DEFAULT_GEMINI_MODEL = "gemini-3-flash-preview";
const REQUEST_TIMEOUT_MS = 25_000;
const MAX_RETRIES = 2;

export type AiProviderErrorCode =
  | "CONFIG_MISSING"
  | "BAD_REQUEST"
  | "RATE_LIMITED"
  | "TIMEOUT"
  | "UNAVAILABLE"
  | "UPSTREAM_ERROR";

export class AiProviderError extends Error {
  public readonly code: AiProviderErrorCode;
  public readonly status: number;
  public readonly retryable: boolean;

  constructor(
    message: string,
    options: { code: AiProviderErrorCode; status: number; retryable?: boolean }
  ) {
    super(message);
    this.name = "AiProviderError";
    this.code = options.code;
    this.status = options.status;
    this.retryable = options.retryable ?? false;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class GeminiAiProvider implements PrepFordAiProvider {
  public readonly providerName = "gemini";

  private getApiKey(): string {
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key) {
      throw new AiProviderError(
        "PrepFord AI is not configured on the server.",
        { code: "CONFIG_MISSING", status: 503, retryable: false }
      );
    }
    return key;
  }

  private getModel(): string {
    return process.env.PREPFORD_GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  }

  public async generateContent(request: AiProviderRequest): Promise<AiProviderResponse> {
    const apiKey = this.getApiKey();
    const model = this.getModel();

    if (!request.contents || request.contents.length === 0) {
      throw new AiProviderError("Message contents are required.", {
        code: "BAD_REQUEST",
        status: 400,
        retryable: false,
      });
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`;

    const payload = {
      systemInstruction: {
        parts: [{ text: request.systemInstruction }],
      },
      contents: request.contents,
      generationConfig: {
        temperature: request.temperature ?? 0.4,
        maxOutputTokens: request.maxOutputTokens ?? 1400,
      },
    };

    let lastError: AiProviderError | null = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (res.status === 429) {
          lastError = new AiProviderError(
            "PrepFord AI is experiencing high demand. Please wait a moment and try again.",
            { code: "RATE_LIMITED", status: 429, retryable: true }
          );
          if (attempt < MAX_RETRIES) {
            await sleep(500 * Math.pow(2, attempt));
            continue;
          }
          throw lastError;
        }

        if (res.status >= 500) {
          lastError = new AiProviderError(
            "The AI service is temporarily unavailable. Please try again shortly.",
            { code: "UNAVAILABLE", status: 503, retryable: true }
          );
          if (attempt < MAX_RETRIES) {
            await sleep(400 * Math.pow(2, attempt));
            continue;
          }
          throw lastError;
        }

        if (!res.ok) {
          const errBody = (await res.json().catch(() => null)) as {
            error?: { status?: string; message?: string };
          } | null;
          const googleStatus = errBody?.error?.status ?? "";
          const googleMessage = errBody?.error?.message ?? "";
          console.error("[GeminiAiProvider] Upstream error:", {
            status: res.status,
            googleStatus,
            model,
          });

          const isConfigOrAuthIssue =
            res.status === 401 ||
            res.status === 403 ||
            res.status === 404 ||
            googleStatus === "PERMISSION_DENIED" ||
            googleStatus === "NOT_FOUND" ||
            /api key/i.test(googleMessage);

          if (isConfigOrAuthIssue) {
            throw new AiProviderError(
              "PrepFord AI is currently unavailable due to a server configuration issue. Please try again later.",
              { code: "CONFIG_MISSING", status: 503, retryable: false }
            );
          }

          throw new AiProviderError(
            "Unable to process AI request. Please rephrase and try again.",
            { code: "UPSTREAM_ERROR", status: res.status >= 400 && res.status < 500 ? 400 : 502 }
          );
        }

        const data = (await res.json().catch(() => null)) as {
          candidates?: Array<{
            finishReason?: string;
            content?: { parts?: Array<{ text?: string }> };
          }>;
        } | null;

        const text =
          data?.candidates?.[0]?.content?.parts
            ?.map((p) => p.text ?? "")
            .join("")
            .trim() ?? "";

        if (!text) {
          throw new AiProviderError(
            "PrepFord AI returned an empty response. Please try again.",
            { code: "UPSTREAM_ERROR", status: 502, retryable: false }
          );
        }

        return {
          text,
          model,
          finishReason: data?.candidates?.[0]?.finishReason,
        };
      } catch (err) {
        clearTimeout(timeoutId);

        if (err instanceof AiProviderError) {
          lastError = err;
          if (!err.retryable || attempt >= MAX_RETRIES) throw err;
          continue;
        }

        const isAbort = err instanceof Error && err.name === "AbortError";
        lastError = new AiProviderError(
          isAbort
            ? "PrepFord AI request timed out. Please try again."
            : "Network error communicating with PrepFord AI.",
          {
            code: isAbort ? "TIMEOUT" : "UNAVAILABLE",
            status: isAbort ? 504 : 503,
            retryable: true,
          }
        );

        if (attempt < MAX_RETRIES) {
          await sleep(400 * Math.pow(2, attempt));
          continue;
        }
        throw lastError;
      }
    }

    throw (
      lastError ??
      new AiProviderError("PrepFord AI request failed.", {
        code: "UNAVAILABLE",
        status: 503,
      })
    );
  }
}

let activeAiProvider: PrepFordAiProvider = new GeminiAiProvider();

export function getPrepFordAiProvider(): PrepFordAiProvider {
  return activeAiProvider;
}

export function setPrepFordAiProvider(provider: PrepFordAiProvider): void {
  activeAiProvider = provider;
}
