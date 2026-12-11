import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { MAX_BODY_BYTES, withGuard } from "@/lib/server/guard";

const FakePayloadSchema = z.object({
  text: z.string().min(1),
});

function makeJsonRequest(
  body: string,
  headers: Record<string, string> = {},
  method = "POST",
): Request {
  return new Request("http://localhost:3000/api/v1/read", {
    method,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: method === "GET" || method === "HEAD" ? undefined : body,
  });
}

describe("withGuard", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.DISABLE_API;
    delete process.env.VERCEL_URL;
    delete process.env.VERCEL_BRANCH_URL;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it("returns 405 METHOD_NOT_ALLOWED for non-POST methods", async () => {
    const wrapped = withGuard(
      { route: "read", schema: FakePayloadSchema, usesExternal: true },
      () => Response.json({ ok: true }),
    );
    const res = await wrapped(
      makeJsonRequest("", { "x-forwarded-for": "FAKE_IP_405" }, "GET"),
    );
    expect(res.status).toBe(405);
    expect(await res.json()).toEqual({
      error: { code: "METHOD_NOT_ALLOWED", retryable: false },
    });
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("returns 400 BAD_REQUEST when Content-Type is not application/json", async () => {
    const wrapped = withGuard(
      { route: "read", schema: FakePayloadSchema, usesExternal: true },
      () => Response.json({ ok: true }),
    );
    const req = new Request("http://localhost:3000/api/v1/read", {
      method: "POST",
      headers: {
        "Content-Type": "text/plain",
        "x-forwarded-for": "FAKE_IP_CT",
      },
      body: '{"text":"FAKE_OK"}',
    });
    const res = await wrapped(req);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: { code: "BAD_REQUEST", retryable: false },
    });
  });

  it("checks Origin strictly against allowlist, blocks prefix lookalikes, and allows missing Origin", async () => {
    process.env.VERCEL_URL = "FAKE-preview-123.vercel.app";
    process.env.VERCEL_BRANCH_URL = "FAKE-branch.vercel.app";

    const wrapped = withGuard(
      { route: "read", schema: FakePayloadSchema, usesExternal: false },
      ({ data }) => Response.json({ echo: data.text }),
    );

    // Allowed origins
    for (const origin of [
      "https://healthnote-explainer.vercel.app",
      "http://localhost:3000",
      "https://FAKE-preview-123.vercel.app",
      "https://FAKE-branch.vercel.app",
    ]) {
      const okRes = await wrapped(
        makeJsonRequest('{"text":"FAKE_HELLO"}', {
          Origin: origin,
          "x-forwarded-for": "FAKE_IP_ORIGIN_OK",
        }),
      );
      expect(okRes.status).toBe(200);
    }

    // Missing Origin is allowed
    const noOriginRes = await wrapped(
      makeJsonRequest('{"text":"FAKE_NO_ORIGIN"}', {
        "x-forwarded-for": "FAKE_IP_ORIGIN_OK",
      }),
    );
    expect(noOriginRes.status).toBe(200);

    // Prefix lookalike & wildcard-like origins are blocked with 403
    for (const badOrigin of [
      "https://healthnote-explainer.vercel.app.evil.example",
      "https://evil-healthnote-explainer.vercel.app",
      "https://random-other.vercel.app",
    ]) {
      const badRes = await wrapped(
        makeJsonRequest('{"text":"FAKE_BAD"}', {
          Origin: badOrigin,
          "x-forwarded-for": "FAKE_IP_ORIGIN_BAD",
        }),
      );
      expect(badRes.status).toBe(403);
      expect(await badRes.json()).toEqual({
        error: { code: "FORBIDDEN_ORIGIN", retryable: false },
      });
    }
  });

  it("enforces check order: bad Origin with oversized body returns 403, not 413", async () => {
    const wrapped = withGuard(
      { route: "read", schema: FakePayloadSchema, usesExternal: true },
      () => Response.json({ ok: true }),
    );
    const res = await wrapped(
      makeJsonRequest('{"text":"FAKE_BIG"}', {
        Origin: "https://healthnote-explainer.vercel.app.evil.example",
        "Content-Length": String(MAX_BODY_BYTES + 100),
        "x-forwarded-for": "FAKE_IP_ORDER",
      }),
    );
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({
      error: { code: "FORBIDDEN_ORIGIN", retryable: false },
    });
  });

  it("rejects Content-Length > 4 MB immediately with 413 TOO_LARGE", async () => {
    const wrapped = withGuard(
      { route: "read", schema: FakePayloadSchema, usesExternal: false },
      () => Response.json({ ok: true }),
    );
    const res = await wrapped(
      makeJsonRequest('{"text":"FAKE_SMALL"}', {
        "Content-Length": String(MAX_BODY_BYTES + 1),
        "x-forwarded-for": "FAKE_IP_CL",
      }),
    );
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({
      error: { code: "TOO_LARGE", retryable: false },
    });
  });

  it("stops reading stream when body exceeds 4 MB without reading the whole stream", async () => {
    const wrapped = withGuard(
      { route: "read", schema: FakePayloadSchema, usesExternal: false },
      () => Response.json({ ok: true }),
    );

    const chunkSize = 1024 * 1024; // 1 MB per pull
    let pulls = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulls += 1;
        if (pulls <= 10) {
          controller.enqueue(new Uint8Array(chunkSize).fill(65));
        } else {
          controller.close();
        }
      },
    });

    const req = new Request("http://localhost:3000/api/v1/read", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "FAKE_IP_STREAM",
      },
      body: stream,
      duplex: "half",
    } as RequestInit & { duplex: "half" });

    const res = await wrapped(req);
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({
      error: { code: "TOO_LARGE", retryable: false },
    });
    // 5 pulls = 5 MB > 4 MB; must stop well before 10 pulls
    expect(pulls).toBeLessThanOrEqual(6);
  });

  it("blocks with 503 DISABLED when DISABLE_API=1 only if usesExternal is true", async () => {
    process.env.DISABLE_API = "1";

    const externalWrapped = withGuard(
      { route: "read", schema: FakePayloadSchema, usesExternal: true },
      () => Response.json({ ok: true }),
    );
    const externalRes = await externalWrapped(
      makeJsonRequest('{"text":"FAKE_EXT"}', {
        "x-forwarded-for": "FAKE_IP_DISABLE",
      }),
    );
    expect(externalRes.status).toBe(503);
    expect(await externalRes.json()).toEqual({
      error: { code: "DISABLED", retryable: true },
    });

    const localWrapped = withGuard(
      { route: "explain", schema: FakePayloadSchema, usesExternal: false },
      ({ data }) => Response.json({ echo: data.text }),
    );
    const localRes = await localWrapped(
      makeJsonRequest('{"text":"FAKE_LOCAL"}', {
        "x-forwarded-for": "FAKE_IP_DISABLE",
      }),
    );
    expect(localRes.status).toBe(200);
  });

  it("returns 429 RATE_LIMITED with positive integer Retry-After when IP exceeds limit", async () => {
    const wrapped = withGuard(
      { route: "explain", schema: FakePayloadSchema, usesExternal: false },
      () => Response.json({ ok: true }),
    );
    const headers = { "x-forwarded-for": "FAKE_IP_429, 10.0.0.1" };
    for (let i = 0; i < 20; i += 1) {
      const ok = await wrapped(makeJsonRequest('{"text":"FAKE_OK"}', headers));
      expect(ok.status).toBe(200);
    }
    const blocked = await wrapped(
      makeJsonRequest('{"text":"FAKE_OVER"}', headers),
    );
    expect(blocked.status).toBe(429);
    expect(await blocked.json()).toEqual({
      error: { code: "RATE_LIMITED", retryable: true },
    });
    const retryAfter = Number(blocked.headers.get("Retry-After"));
    expect(Number.isInteger(retryAfter)).toBe(true);
    expect(retryAfter).toBeGreaterThan(0);
  });

  it("returns 400 BAD_REQUEST for invalid JSON or zod schema mismatch", async () => {
    const wrapped = withGuard(
      { route: "read", schema: FakePayloadSchema, usesExternal: false },
      () => Response.json({ ok: true }),
    );

    const badJson = await wrapped(
      makeJsonRequest("{broken", { "x-forwarded-for": "FAKE_IP_BADJSON" }),
    );
    expect(badJson.status).toBe(400);
    expect(await badJson.json()).toEqual({
      error: { code: "BAD_REQUEST", retryable: false },
    });

    const badSchema = await wrapped(
      makeJsonRequest('{"text":""}', { "x-forwarded-for": "FAKE_IP_BADZOD" }),
    );
    expect(badSchema.status).toBe(400);
    expect(await badSchema.json()).toEqual({
      error: { code: "BAD_REQUEST", retryable: false },
    });
  });

  it("adds Cache-Control: no-store and X-Content-Type-Options: nosniff to handler responses", async () => {
    const wrapped = withGuard(
      { route: "read", schema: FakePayloadSchema, usesExternal: false },
      () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    const res = await wrapped(
      makeJsonRequest('{"text":"FAKE_HDR"}', {
        "x-forwarded-for": "FAKE_IP_HDR",
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("never leaks FAKE_MARK to console, stdout, or stderr on success, 500 error, or bad body", async () => {
    const stdoutSpy = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);
    const stderrSpy = vi
      .spyOn(process.stderr, "write")
      .mockImplementation(() => true);
    const consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const consoleWarnSpy = vi
      .spyOn(console, "warn")
      .mockImplementation(() => {});

    const okWrapped = withGuard(
      { route: "read", schema: FakePayloadSchema, usesExternal: false },
      ({ data }) => Response.json({ echo: data.text }),
    );
    const okRes = await okWrapped(
      makeJsonRequest('{"text":"FAKE_MARK"}', {
        "x-forwarded-for": "FAKE_IP_LEAK_1",
      }),
    );
    expect(okRes.status).toBe(200);

    const throwWrapped = withGuard(
      { route: "read", schema: FakePayloadSchema, usesExternal: false },
      () => {
        throw new Error("boom FAKE_MARK");
      },
    );
    const errRes = await throwWrapped(
      makeJsonRequest('{"text":"FAKE_MARK"}', {
        "x-forwarded-for": "FAKE_IP_LEAK_2",
      }),
    );
    expect(errRes.status).toBe(500);
    expect(await errRes.json()).toEqual({
      error: { code: "INTERNAL", retryable: true },
    });

    const badRes = await okWrapped(
      makeJsonRequest('{"wrong":"FAKE_MARK"}', {
        "x-forwarded-for": "FAKE_IP_LEAK_3",
      }),
    );
    expect(badRes.status).toBe(400);

    const allOutputs = [
      ...stdoutSpy.mock.calls.map((c) => String(c[0])),
      ...stderrSpy.mock.calls.map((c) => String(c[0])),
      ...consoleLogSpy.mock.calls.map((c) => c.join(" ")),
      ...consoleErrorSpy.mock.calls.map((c) => c.join(" ")),
      ...consoleWarnSpy.mock.calls.map((c) => c.join(" ")),
    ];
    for (const line of allOutputs) {
      expect(line).not.toContain("FAKE_MARK");
    }
    expect(stdoutSpy).toHaveBeenCalledWith('{"route":"read","code":"INTERNAL"}\n');
    expect(consoleLogSpy).not.toHaveBeenCalled();
    expect(consoleErrorSpy).not.toHaveBeenCalled();
    expect(consoleWarnSpy).not.toHaveBeenCalled();
  });
});
