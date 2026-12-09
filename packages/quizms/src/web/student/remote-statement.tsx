import { type ReactNode, useCallback } from "react";

// @ts-expect-error
import { createFromFetch } from "react-server-dom-webpack/client";
import useSWR from "swr/immutable";

import { BaseStatement } from "./base-statement";
import { useStudent } from "./context";

type ReactPromise<T> = PromiseLike<T> & {
  status?: "fulfilled" | "rejected";
  value?: T;
  reason?: any;
};

const moduleCache = new Map<string, ReactPromise<any>>();

type ModuleLoader = ((id: string) => ReactPromise<any>) & { u: any };

type Props = {
  statementUrl: () => Promise<string> | string;
  stylesheetUrl?: () => Promise<string> | string;
  moduleUrl: (id: string) => Promise<string> | string;
};

export function RemoteStatement({ statementUrl, stylesheetUrl, moduleUrl }: Props) {
  const loader: ModuleLoader = (id: string) => {
    const cachedModule = moduleCache.get(id);
    if (cachedModule) {
      return cachedModule;
    }

    const promise = Promise.resolve(moduleUrl(id)).then(
      (url) => import(/* @vite-ignore */ url),
    ) as ReactPromise<any>;
    promise.then(
      (value) => {
        promise.status = "fulfilled";
        promise.value = value;
      },
      (reason) => {
        promise.status = "rejected";
        promise.reason = reason;
      },
    );

    moduleCache.set(id, promise);
    return promise;
  };
  loader.u = globalThis.__webpack_require__;
  globalThis.__webpack_require__ = loader;

  return (
    <BaseStatement>
      <InnerStatement statementUrl={statementUrl} />
      {stylesheetUrl && <StatementStylesheet stylesheetUrl={stylesheetUrl} />}
    </BaseStatement>
  );
}

function StatementStylesheet({ stylesheetUrl }: { stylesheetUrl: () => Promise<string> | string }) {
  const { student } = useStudent();
  const { data } = useSWR(
    `statement/${student.contestId}/${student.variantId}/stylesheet`,
    stylesheetUrl,
    { suspense: true },
  );
  return <link rel="stylesheet" href={data} />;
}

const STATEMENT_TIMEOUT_MS = 15_000;
const STATEMENT_MAX_RETRIES = 3;
const STATEMENT_RETRY_BASE_MS = 1_000;

const NON_RETRYABLE_STORAGE_CODES = new Set([
  "storage/unauthorized",
  "storage/object-not-found",
  "storage/unauthenticated",
  "storage/invalid-argument",
  "storage/canceled",
]);

class StatementFetchError extends Error {
  constructor(public status: number) {
    super(`Failed to fetch statement: HTTP ${status}`);
  }
}

function isRetryableError(err: unknown): boolean {
  if (err instanceof StatementFetchError) {
    return err.status === 408 || err.status === 429 || err.status >= 500;
  }
  if (typeof err === "object" && err !== null && "code" in err) {
    return !NON_RETRYABLE_STORAGE_CODES.has(String((err as { code: unknown }).code));
  }
  return true;
}

function abortablePromise<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) {
    return Promise.reject(signal.reason);
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener("abort", onAbort);
        resolve(value);
      },
      (err) => {
        signal.removeEventListener("abort", onAbort);
        reject(err);
      },
    );
  });
}

async function fetchStatementAttempt(
  statementUrl: () => Promise<string> | string,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const resetTimer = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      controller.abort(new DOMException("Statement download timed out", "TimeoutError"));
    }, timeoutMs);
  };

  resetTimer();
  try {
    const url = await abortablePromise(Promise.resolve(statementUrl()), controller.signal);
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new StatementFetchError(res.status);
    }
    if (!res.body) {
      return res;
    }

    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    for (;;) {
      resetTimer();
      const { done, value } = await abortablePromise(reader.read(), controller.signal);
      if (done) break;
      chunks.push(value);
    }

    return new Response(
      new ReadableStream({
        start(streamController) {
          for (const chunk of chunks) {
            streamController.enqueue(chunk);
          }
          streamController.close();
        },
      }),
      {
        status: res.status,
        statusText: res.statusText,
        headers: res.headers,
      },
    );
  } finally {
    clearTimeout(timer);
  }
}

export type FetchStatementOptions = {
  timeoutMs?: number;
  maxRetries?: number;
  retryDelayMs?: number;
};

/**
 * Fetches the statement payload with a per-activity (stall) timeout and exponential backoff
 * retries on transient network, server, or mid-stream errors.
 */
export async function fetchStatementWithRetry(
  statementUrl: () => Promise<string> | string,
  options: FetchStatementOptions = {},
): Promise<Response> {
  const timeoutMs = options.timeoutMs ?? STATEMENT_TIMEOUT_MS;
  const maxRetries = options.maxRetries ?? STATEMENT_MAX_RETRIES;
  const retryDelayMs = options.retryDelayMs ?? STATEMENT_RETRY_BASE_MS;

  for (let attempt = 0; ; attempt++) {
    try {
      return await fetchStatementAttempt(statementUrl, timeoutMs);
    } catch (err) {
      if (attempt >= maxRetries || !isRetryableError(err)) {
        throw err;
      }
      const delay = retryDelayMs * 2 ** attempt + Math.random() * retryDelayMs * 0.5;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

function InnerStatement({ statementUrl }: Pick<Props, "statementUrl">) {
  const { student, language } = useStudent();

  const fetcher = useCallback(() => {
    const modulesMap = new Proxy(
      {},
      {
        get: (_, moduleId) => {
          return {
            "*": {
              id: moduleId,
              chunks: [],
              name: "*",
            },
          };
        },
      },
    );

    return createFromFetch(fetchStatementWithRetry(statementUrl), {
      serverConsumerManifest: { modulesMap },
    }) as Promise<ReactNode>;
  }, [statementUrl]);

  const { data } = useSWR(
    `statement/${student.contestId}/${student.variantId}/${language}/statement`,
    fetcher,
    { suspense: true },
  );
  return data;
}

declare global {
  var __webpack_require__: ModuleLoader;
}
