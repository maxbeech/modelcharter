// @vitest-environment node
/**
 * Contract tests for this product's ThreadCamp Mail client.
 *
 * The `node` environment above is load-bearing, not cosmetic: the client
 * refuses to run where `window` exists, because its API key must never reach a
 * browser. Under a product whose vitest defaults to jsdom, every test here
 * would otherwise hit that guard instead of the behaviour it means to check.
 *
 * ⚠️ GENERATED from `_services/threadcamp-mail/threadcamp-mail.test.ts`.
 * Edit it there and re-run `node _services/threadcamp-mail/install.mjs --write <product>`.
 *
 * These test the properties a transactional sender must not get wrong: it never
 * reports success it did not get, it never turns a held-for-approval message
 * into "delivered", it surfaces ThreadCamp's real error message and HTTP
 * status, it never lets a failure (including a thrown fetch) propagate, and it
 * never sends from an address the configuration did not name.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { sendEmail, emailEnabled, mailConfig, failureDetail } from "../lib/threadcamp-mail";

const ORIGINAL_ENV = { ...process.env };

function configure(over: Record<string, string | undefined> = {}) {
  process.env.THREADCAMP_API_KEY = "sk_live_test";
  process.env.THREADCAMP_FROM_EMAIL = "hello@mail.example.com";
  process.env.THREADCAMP_API_URL = "https://tc.test/v1";
  delete process.env.THREADCAMP_FROM_NAME;
  for (const [k, v] of Object.entries(over)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
}

function mockFetch(responses: Array<{ ok: boolean; body: unknown; status?: number }>) {
  const calls: Array<{ url: string; body: Record<string, unknown>; headers: Record<string, string> }> = [];
  let i = 0;
  const fn = vi.fn(async (url: string, init: RequestInit) => {
    const r = responses[Math.min(i++, responses.length - 1)]!;
    calls.push({
      url,
      body: JSON.parse(String(init.body ?? "{}")),
      headers: init.headers as Record<string, string>,
    });
    return {
      ok: r.ok,
      status: r.status ?? (r.ok ? 201 : 400),
      json: async () => r.body,
      text: async () => JSON.stringify(r.body),
    } as unknown as Response;
  });
  vi.stubGlobal("fetch", fn);
  return calls;
}

const OK = { ok: true, body: { id: "msg_1", object: "message", status: "sent", thread_id: "thr_1" } };

beforeEach(() => {
  process.env = { ...ORIGINAL_ENV };
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  process.env = { ...ORIGINAL_ENV };
});

describe("configuration", () => {
  it("is disabled, and says so, without a key AND a from-address", () => {
    delete process.env.THREADCAMP_API_KEY;
    delete process.env.THREADCAMP_FROM_EMAIL;
    expect(emailEnabled()).toBe(false);

    configure({ THREADCAMP_FROM_EMAIL: undefined });
    expect(emailEnabled()).toBe(false); // a key alone is not enough

    configure({ THREADCAMP_API_KEY: undefined });
    expect(emailEnabled()).toBe(false); // an address alone is not enough

    configure({ THREADCAMP_API_KEY: "   " });
    expect(emailEnabled()).toBe(false); // whitespace is not a key

    configure();
    expect(emailEnabled()).toBe(true);
  });

  it("defaults to the hosted API and strips a trailing slash", () => {
    configure({ THREADCAMP_API_URL: undefined });
    expect(mailConfig().apiUrl).toBe("https://www.threadcamp.com/v1");
    configure({ THREADCAMP_API_URL: "https://tc.test/v1/" });
    expect(mailConfig().apiUrl).toBe("https://tc.test/v1");
  });

  it("splits a `Name <addr>` from-address into address and display name", () => {
    configure({ THREADCAMP_FROM_EMAIL: "Example Co <hello@mail.example.com>" });
    expect(mailConfig()).toMatchObject({ fromEmail: "hello@mail.example.com", fromName: "Example Co" });
    configure({ THREADCAMP_FROM_EMAIL: "Example Co <hello@mail.example.com>", THREADCAMP_FROM_NAME: "Override" });
    expect(mailConfig().fromName).toBe("Override");
  });
});

describe("sendEmail", () => {
  it("refuses, without calling the API, when unconfigured", async () => {
    delete process.env.THREADCAMP_API_KEY;
    const fetchSpy = mockFetch([OK]);
    const result = await sendEmail({ to: "a@b.co", subject: "s", text: "t" });
    expect(result).toEqual({ sent: false, reason: "not_configured" });
    expect(fetchSpy).toHaveLength(0);
  });

  it("posts a Resend-shaped body to /emails with the bearer key and the configured from", async () => {
    configure({ THREADCAMP_FROM_NAME: "Example" });
    const calls = mockFetch([OK]);
    const result = await sendEmail({ to: "a@b.co", subject: "Hello", markdown: "**hi**", replyTo: "r@b.co" });

    expect(result).toEqual({
      sent: true,
      id: "msg_1",
      status: "sent",
      threadId: "thr_1",
      replyTo: null,
      suppressed: [],
    });
    expect(calls[0]!.url).toBe("https://tc.test/v1/emails");
    expect(calls[0]!.headers.authorization).toBe("Bearer sk_live_test");
    expect(calls[0]!.body).toEqual({
      from: "hello@mail.example.com",
      from_name: "Example",
      to: ["a@b.co"],
      subject: "Hello",
      markdown: "**hi**",
      reply_to: "r@b.co",
    });
  });

  it("sends several recipients as ONE request", async () => {
    configure();
    const calls = mockFetch([OK]);
    await sendEmail({ to: [" a@b.co ", "c@d.co", ""], subject: "s", text: "t", bcc: ["z@z.co"] });
    expect(calls).toHaveLength(1);
    expect(calls[0]!.body).toMatchObject({ to: ["a@b.co", "c@d.co"], bcc: ["z@z.co"] });
  });

  it("uses clientId as both the idempotency header and client_id, and maps thread + attachments", async () => {
    configure();
    const calls = mockFetch([OK]);
    await sendEmail({
      to: "a@b.co",
      subject: "s",
      text: "t",
      clientId: "reset-9f2c",
      replyToThreadId: "thr_9",
      attachments: [{ filename: "a.ics", content: "QUJD", contentType: "text/calendar" }],
    });
    expect(calls[0]!.headers["idempotency-key"]).toBe("reset-9f2c");
    expect(calls[0]!.body).toMatchObject({
      client_id: "reset-9f2c",
      thread_id: "thr_9",
      attachments: [{ filename: "a.ics", content_base64: "QUJD", content_type: "text/calendar" }],
    });
  });

  it("sends no idempotency header when the caller gave no clientId", async () => {
    configure();
    const calls = mockFetch([OK]);
    await sendEmail({ to: "a@b.co", subject: "s", text: "t" });
    expect(calls[0]!.headers).not.toHaveProperty("idempotency-key");
    expect(calls[0]!.body).not.toHaveProperty("client_id");
  });

  it("puts a bare `from` local-part on the configured domain, and passes a full address through", async () => {
    configure();
    const calls = mockFetch([OK]);
    await sendEmail({ to: "a@b.co", subject: "s", text: "t", from: "Support" });
    await sendEmail({ to: "a@b.co", subject: "s", text: "t", from: "billing@other.example.org" });
    expect(calls[0]!.body.from).toBe("support@mail.example.com");
    expect(calls[1]!.body.from).toBe("billing@other.example.org");
  });

  it("refuses an empty recipient list or body without calling the API", async () => {
    configure();
    const fetchSpy = mockFetch([OK]);
    expect(await sendEmail({ to: [" "], subject: "s", text: "t" })).toMatchObject({ sent: false, reason: "error" });
    expect(await sendEmail({ to: "a@b.co", subject: "s" })).toMatchObject({ sent: false, reason: "error" });
    expect(fetchSpy).toHaveLength(0);
  });

  it("reports a held message as pending_approval, not as delivered", async () => {
    configure();
    mockFetch([
      { ok: true, status: 202, body: { id: "msg_9", status: "pending_approval", approval_id: "msg_9", thread_id: "thr_9" } },
    ]);
    const result = await sendEmail({ to: "a@b.co", subject: "s", text: "t" });
    expect(result).toMatchObject({ sent: true, id: "msg_9", status: "pending_approval", threadId: "thr_9" });
  });

  it("passes through scheduled, test-mode and replayed sends with their own status", async () => {
    configure();
    mockFetch([
      { ok: true, status: 202, body: { id: "m2", status: "scheduled" } },
      { ok: true, status: 201, body: { id: "m3", status: "test", delivered: false, mode: "test" } },
      { ok: true, status: 200, body: { id: "m1", status: "sent", idempotent: true } },
    ]);
    expect(await sendEmail({ to: "a@b.co", subject: "s", text: "t" })).toMatchObject({ status: "scheduled" });
    expect(await sendEmail({ to: "a@b.co", subject: "s", text: "t" })).toMatchObject({ status: "test" });
    expect(await sendEmail({ to: "a@b.co", subject: "s", text: "t" })).toMatchObject({ sent: true, id: "m1" });
  });

  it("surfaces suppressed recipients and where replies will land", async () => {
    configure();
    const replyTo = {
      address: "hello+abc@mail.example.com",
      reason: "sending_domain",
      detail: "Replies are received on mail.example.com and thread back automatically.",
    };
    mockFetch([
      { ok: true, body: { id: "m1", status: "sent", suppressed: ["bad@x.co"], reply_to: replyTo } },
      { ok: true, body: { id: "m2", status: "sent", reply_to: "hello@mail.example.com" } },
    ]);
    expect(await sendEmail({ to: ["a@b.co", "bad@x.co"], subject: "s", text: "t" })).toMatchObject({
      suppressed: ["bad@x.co"],
      replyTo,
    });
    expect(await sendEmail({ to: "a@b.co", subject: "s", text: "t" })).toMatchObject({
      replyTo: { address: "hello@mail.example.com" },
    });
  });

  it("does not claim a send when a 2xx has no message id, or no status", async () => {
    configure();
    mockFetch([{ ok: true, body: {} }, { ok: true, body: { id: "m1" } }]);
    expect(await sendEmail({ to: "a@b.co", subject: "s", text: "t" })).toMatchObject({ sent: false, reason: "error" });
    expect(await sendEmail({ to: "a@b.co", subject: "s", text: "t" })).toMatchObject({ sent: true, status: "unknown" });
  });

  it("surfaces ThreadCamp's structured {error:{type,message}} rejection and HTTP status on a bad key", async () => {
    // The API answers a bad key with exactly this body. Reading only string
    // errors turned it into a bare "HTTP 401", the failure that hid a revoked key.
    configure();
    mockFetch([
      {
        ok: false,
        status: 401,
        body: {
          error: {
            type: "authentication_error",
            message: "Missing or invalid API key. Pass `Authorization: Bearer sk_...`.",
            request_id: "req_1",
          },
        },
      },
    ]);
    const result = await sendEmail({ to: "a@b.co", subject: "s", text: "t" });
    expect(result).toEqual({
      sent: false,
      reason: "error",
      error: "Missing or invalid API key. Pass `Authorization: Bearer sk_...`. (authentication_error, HTTP 401, request req_1)",
      status: 401,
    });
  });

  it("surfaces a 4xx recipient/field rejection with the offending param", async () => {
    configure();
    mockFetch([
      {
        ok: false,
        status: 400,
        body: { error: { type: "invalid_request_error", message: "`to` is required.", param: "to" } },
      },
    ]);
    const result = await sendEmail({ to: "a@b.co", subject: "s", text: "t" });
    expect(result).toEqual({
      sent: false,
      reason: "error",
      error: "`to` is required. (invalid_request_error, param to, HTTP 400)",
      status: 400,
    });
  });

  it("surfaces a refused from-address and a quota stop verbatim", async () => {
    configure();
    mockFetch([
      {
        ok: false,
        status: 400,
        body: { error: { type: "invalid_request_error", message: "from must be one of your inbox addresses", param: "from" } },
      },
      { ok: false, status: 402, body: { error: { type: "quota_exceeded", message: "Monthly send allowance reached." } } },
    ]);
    expect(await sendEmail({ to: "a@b.co", subject: "s", text: "t", from: "ghost" })).toMatchObject({
      status: 400,
      error: expect.stringContaining("from must be one of your inbox addresses"),
    });
    expect(await sendEmail({ to: "a@b.co", subject: "s", text: "t" })).toMatchObject({
      status: 402,
      error: expect.stringContaining("Monthly send allowance reached."),
    });
  });

  it("still surfaces a string error body, and falls back to the status for an unreadable one", async () => {
    configure();
    mockFetch([
      { ok: false, status: 400, body: { error: "recipient is suppressed after a hard bounce" } },
      { ok: false, status: 502, body: {} },
    ]);
    expect(await sendEmail({ to: "a@b.co", subject: "s", text: "t" })).toMatchObject({
      error: "recipient is suppressed after a hard bounce",
      status: 400,
    });
    expect(await sendEmail({ to: "a@b.co", subject: "s", text: "t" })).toMatchObject({ error: "HTTP 502", status: 502 });
  });

  it("never throws when fetch itself throws (network down, timeout)", async () => {
    configure();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fetch failed"); }));
    const result = await sendEmail({ to: "a@b.co", subject: "s", text: "t" });
    expect(result).toEqual({ sent: false, reason: "error", error: "fetch failed" });
  });

  it("never throws on a non-JSON error page", async () => {
    configure();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 503, json: async () => { throw new SyntaxError("Unexpected token <"); } }) as unknown as Response),
    );
    expect(await sendEmail({ to: "a@b.co", subject: "s", text: "t" })).toEqual({
      sent: false,
      reason: "error",
      error: "HTTP 503",
      status: 503,
    });
  });

  it("never puts the API key in a log line or an error", async () => {
    configure();
    mockFetch([{ ok: false, status: 401, body: { error: { type: "authentication_error", message: "bad key" } } }]);
    const result = await sendEmail({ to: "a@b.co", subject: "s", text: "t" });
    const logged = JSON.stringify([...vi.mocked(console.error).mock.calls, ...vi.mocked(console.warn).mock.calls, result]);
    expect(logged).not.toContain("sk_live_test");
  });
});

describe("failureDetail", () => {
  it("composes message, type, param, status and request id", () => {
    expect(
      failureDetail({ error: { type: "invalid_request_error", message: "bad", param: "from", request_id: "r1" } }, 400),
    ).toBe("bad (invalid_request_error, param from, HTTP 400, request r1)");
  });
  it("accepts a `code` in place of `type`, and a type with no message", () => {
    expect(failureDetail({ error: { code: "unauthorized", message: "Invalid API key" } }, 401)).toBe(
      "Invalid API key (unauthorized, HTTP 401)",
    );
    expect(failureDetail({ error: { type: "rate_limit_error" } }, 429)).toBe("rate_limit_error, HTTP 429");
  });
  it("falls back to the status for anything unusable", () => {
    expect(failureDetail(null, 500)).toBe("HTTP 500");
    expect(failureDetail({ error: {} }, 500)).toBe("HTTP 500");
  });
});
