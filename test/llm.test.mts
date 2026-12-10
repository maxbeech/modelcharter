// Provider selection, the OpenRouter response handling and the PDF text path.
// Runs with --conditions=react-server because these modules are server-only.
// No network: OpenRouter is driven through a stub fetch.
import { eq, ok, done } from "./_assert.mts";
import { aiProvider, callJson, stripFence, AiError } from "../lib/ai/llm.ts";
import { pagesFromText, pageMarked, readPdf } from "../lib/review/pdf.ts";
import { ReviewError } from "../lib/review/types.ts";

// ── provider is chosen by configuration only ────────────────────────────────
eq(aiProvider({}), null, "no keys, no provider");
eq(aiProvider({ OPENROUTER_API_KEY: "k" }), "openrouter", "OpenRouter when it is the only key");
eq(aiProvider({ ANTHROPIC_API_KEY: "k", OPENROUTER_API_KEY: "k" }), "anthropic", "Claude API preferred when both are set");
eq(aiProvider({ ANTHROPIC_API_KEY: "k", OPENROUTER_API_KEY: "k", MODELCHARTER_AI_PROVIDER: "openrouter" }), "openrouter", "explicit provider wins");
eq(aiProvider({ OPENROUTER_API_KEY: "k", MODELCHARTER_AI_PROVIDER: "anthropic" }), null, "forcing a provider with no key is not configured, never a silent switch");
eq(stripFence("```json\n{\"a\":1}\n```"), "{\"a\":1}", "code fences are stripped");

// ── OpenRouter responses map to explicit errors ─────────────────────────────
const saved = { ...process.env };
delete process.env.ANTHROPIC_API_KEY;
delete process.env.MODELCHARTER_AI_PROVIDER;
process.env.OPENROUTER_API_KEY = "test";
const stub = (status: number, body: unknown) => (async () => new Response(typeof body === "string" ? body : JSON.stringify(body), { status })) as unknown as typeof fetch;
const base = { name: "t", schema: {}, system: "s", user: "u" };

async function code(fetchImpl: typeof fetch): Promise<string> {
  try { await callJson({ ...base, fetchImpl }); return "none"; } catch (e) { return e instanceof AiError ? e.code : "other"; }
}
eq(await code(stub(402, "no credit")), "payment_required", "402 is payment_required");
eq(await code(stub(500, "boom")), "http", "5xx is http");
eq(await code(stub(200, "not json")), "bad_output", "non-JSON body is bad_output");
eq(await code(stub(200, { choices: [{ message: { content: "{oops" } }] })), "bad_output", "invalid JSON content is bad_output");
const good = await callJson<{ a: number }>({ ...base, fetchImpl: stub(200, { model: "m1", choices: [{ message: { content: "{\"a\":2}" } }] }) });
eq(good, { data: { a: 2 }, model: "m1" }, "valid content parses");
process.env = saved;

// ── document text ───────────────────────────────────────────────────────────
let short: unknown = null;
try { pagesFromText("too short"); } catch (e) { short = e; }
ok(short instanceof ReviewError && short.code === "empty", "pasted text under 200 characters is refused");
const pages = pagesFromText("Clause. ".repeat(60));
ok(pages.length >= 1, "pasted text becomes pages");
ok(pageMarked(["a", "b"]).includes("[PAGE 2]"), "pages are marked for the model");
let notPdf: unknown = null;
try { await readPdf(new TextEncoder().encode("hello world")); } catch (e) { notPdf = e; }
ok(notPdf instanceof ReviewError, "a file that is not a PDF is refused with a ReviewError");

done("llm");
