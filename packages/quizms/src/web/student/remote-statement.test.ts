import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchStatementWithRetry } from "./remote-statement";

function streamFromChunks(chunks: string[], delayMs = 0, stallAfterFirst = false) {
  const encoder = new TextEncoder();
  let index = 0;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (index > 0 && stallAfterFirst) {
        await new Promise(() => {});
      }
      if (delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
      if (index >= chunks.length) {
        controller.close();
        return;
      }
      controller.enqueue(encoder.encode(chunks[index++]));
    },
  });
}

describe("fetchStatementWithRetry", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns the buffered response on success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(streamFromChunks(["hello ", "world"]), { status: 200 })),
    );

    const res = await fetchStatementWithRetry(() => "https://example.com/statement.txt", {
      timeoutMs: 100,
      retryDelayMs: 1,
    });
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("hello world");
  });

  it("retries transient HTTP 503 responses and succeeds", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("Service Unavailable", { status: 503 }))
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const res = await fetchStatementWithRetry(() => "https://example.com/statement.txt", {
      timeoutMs: 100,
      maxRetries: 2,
      retryDelayMs: 1,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await res.text()).toBe("ok");
  });

  it("retries when fetch hangs past timeoutMs", async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(
        (_url: string, init?: RequestInit) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
          }),
      )
      .mockResolvedValueOnce(new Response("recovered", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const res = await fetchStatementWithRetry(() => "https://example.com/statement.txt", {
      timeoutMs: 25,
      maxRetries: 2,
      retryDelayMs: 1,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await res.text()).toBe("recovered");
  });

  it("resets the stall timeout while chunks keep arriving", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(streamFromChunks(["a", "b", "c", "d"], 15), { status: 200 })),
    );

    const res = await fetchStatementWithRetry(() => "https://example.com/statement.txt", {
      timeoutMs: 40,
      maxRetries: 0,
      retryDelayMs: 1,
    });
    expect(await res.text()).toBe("abcd");
  });

  it("retries when the stream stalls mid-body", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(streamFromChunks(["part1", "part2"], 0, true)))
      .mockResolvedValueOnce(new Response(streamFromChunks(["part1", "part2"])));
    vi.stubGlobal("fetch", fetchMock);

    const res = await fetchStatementWithRetry(() => "https://example.com/statement.txt", {
      timeoutMs: 30,
      maxRetries: 2,
      retryDelayMs: 1,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(await res.text()).toBe("part1part2");
  });

  it("does not retry non-retryable HTTP 403 or storage/unauthorized errors", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("Forbidden", { status: 403 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchStatementWithRetry(() => "https://example.com/statement.txt", {
        timeoutMs: 100,
        maxRetries: 3,
        retryDelayMs: 1,
      }),
    ).rejects.toThrow("HTTP 403");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const urlMock = vi.fn().mockRejectedValue({ code: "storage/unauthorized" });
    await expect(
      fetchStatementWithRetry(urlMock, { timeoutMs: 100, maxRetries: 3, retryDelayMs: 1 }),
    ).rejects.toEqual({ code: "storage/unauthorized" });
    expect(urlMock).toHaveBeenCalledTimes(1);
  });

  it("throws after exhausting maxRetries", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("network error"));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      fetchStatementWithRetry(() => "https://example.com/statement.txt", {
        timeoutMs: 100,
        maxRetries: 2,
        retryDelayMs: 1,
      }),
    ).rejects.toThrow("network error");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
