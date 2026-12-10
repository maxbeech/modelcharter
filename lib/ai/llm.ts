import "server-only";
import Anthropic from "@anthropic-ai/sdk";

// The one way ModelCharter talks to a language model: a single call that must
// answer in a strict JSON schema. Two providers, chosen by configuration and
// never swapped at runtime on failure:
//   - "anthropic": the Claude API through the official SDK, structured outputs
//     via output_config.format. Used when ANTHROPIC_API_KEY is set.
//     https://platform.claude.com/docs/en/build-with-claude/structured-outputs
//   - "openrouter": the portfolio's standard OpenAI-compatible gateway with a
//     json_schema response format. Used when only OPENROUTER_API_KEY is set.
//     https://openrouter.ai/docs/features/structured-outputs
// MODELCHARTER_AI_PROVIDER forces one. A failed call throws an AiError; it
// never retries on the other provider and never returns a guess.

export type AiErrorCode = "not_configured" | "http" | "payment_required" | "timeout" | "bad_output" | "refused";

export class AiError extends Error {
  constructor(public code: AiErrorCode, message: string, public detail?: unknown) {
    super(message);
    this.name = "AiError";
  }
}

export interface JsonCall {
  /** Short schema name, e.g. "agreement_review". */
  name: string;
  schema: Record<string, unknown>;
  system: string;
  user: string;
  maxTokens?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export type Provider = "anthropic" | "openrouter";

export function aiProvider(env: Record<string, string | undefined> = process.env): Provider | null {
  const forced = env.MODELCHARTER_AI_PROVIDER?.trim();
  if (forced === "anthropic") return env.ANTHROPIC_API_KEY?.trim() ? "anthropic" : null;
  if (forced === "openrouter") return env.OPENROUTER_API_KEY?.trim() ? "openrouter" : null;
  if (env.ANTHROPIC_API_KEY?.trim()) return "anthropic";
  if (env.OPENROUTER_API_KEY?.trim()) return "openrouter";
  return null;
}

export const aiConfigured = (): boolean => aiProvider() !== null;

const ANTHROPIC_MODEL = () => process.env.MODELCHARTER_AI_MODEL?.trim() || "claude-opus-5-5";
const OPENROUTER_MODEL = () => process.env.MODELCHARTER_OPENROUTER_MODEL?.trim() || "anthropic/claude-opus-5.5";

export async function callJson<T>(call: JsonCall): Promise<{ data: T; model: string }> {
  const provider = aiProvider();
  if (!provider) throw new AiError("not_configured", "The document reader is not set up on this server.");
  return provider === "anthropic" ? callAnthropic<T>(call) : callOpenRouter<T>(call);
}

// ── Claude API ────────────────────────────────────────────────────────────────

async function callAnthropic<T>(call: JsonCall): Promise<{ data: T; model: string }> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: call.timeoutMs ?? 170_000, maxRetries: 1 });
  let message: Anthropic.Beta.BetaMessage;
  try {
    // Streamed so a long contract never trips the HTTP timeout. Server-side
    // fallbacks route a safety decline to another model inside the same call.
    const stream = client.beta.messages.stream({
      model: ANTHROPIC_MODEL(),
      max_tokens: call.maxTokens ?? 16_000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: call.system,
      messages: [{ role: "user", content: call.user }],
      output_config: { effort: "medium", format: { type: "json_schema", schema: call.schema } },
    });
    message = await stream.finalMessage();
  } catch (err) {
    if (err instanceof Anthropic.APIConnectionTimeoutError) throw new AiError("timeout", "Reading the document took too long.");
    if (err instanceof Anthropic.RateLimitError) throw new AiError("http", "The document reader is busy.", { status: 429 });
    if (err instanceof Anthropic.APIError) {
      const payment = err.status === 402 || /credit balance/i.test(err.message);
      throw new AiError(payment ? "payment_required" : "http", `The document reader answered ${err.status ?? "with an error"}.`, { status: err.status, message: err.message.slice(0, 500) });
    }
    throw new AiError("http", "Could not reach the document reader.", err);
  }
  if (message.stop_reason === "refusal") throw new AiError("refused", "The document reader declined this document.", message.stop_details ?? null);
  if (message.stop_reason === "max_tokens") throw new AiError("bad_output", "The review was cut short.", { stop_reason: message.stop_reason });
  const text = message.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text").map((b) => b.text).join("");
  return { data: parseJson<T>(text), model: message.model };
}

// ── OpenRouter ────────────────────────────────────────────────────────────────

const OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

async function callOpenRouter<T>(call: JsonCall): Promise<{ data: T; model: string }> {
  const model = OPENROUTER_MODEL();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), call.timeoutMs ?? 170_000);
  let res: Response;
  try {
    res = await (call.fetchImpl ?? fetch)(OPENROUTER_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY?.trim()}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://www.modelcharter.com",
        "X-Title": "ModelCharter",
      },
      body: JSON.stringify({
        model,
        max_tokens: call.maxTokens ?? 16_000,
        messages: [
          { role: "system", content: call.system },
          { role: "user", content: call.user },
        ],
        response_format: { type: "json_schema", json_schema: { name: call.name, strict: true, schema: call.schema } },
      }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") throw new AiError("timeout", "Reading the document took too long.");
    throw new AiError("http", "Could not reach the document reader.", err);
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  if (res.status === 402) throw new AiError("payment_required", "The document reader is out of credit.", { status: 402, body: text.slice(0, 500) });
  if (!res.ok) throw new AiError("http", `The document reader answered ${res.status}.`, { status: res.status, body: text.slice(0, 500) });
  let payload: { model?: string; choices?: { message?: { content?: string | null } }[] };
  try {
    payload = JSON.parse(text);
  } catch {
    throw new AiError("bad_output", "The document reader sent something that is not JSON.", text.slice(0, 500));
  }
  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new AiError("bad_output", "The document reader sent an empty answer.", text.slice(0, 500));
  return { data: parseJson<T>(content), model: payload.model ?? model };
}

function parseJson<T>(text: string): T {
  try {
    return JSON.parse(stripFence(text)) as T;
  } catch {
    throw new AiError("bad_output", "The document reader's answer was not valid JSON.", text.slice(0, 500));
  }
}

/** Some models wrap JSON in a code fence even in schema mode. */
export function stripFence(s: string): string {
  const t = s.trim();
  const m = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(t);
  return m ? m[1] : t;
}
