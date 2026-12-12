// @vitest-environment happy-dom
import { Suspense } from "react";

import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useUserAgent } from "./user-agent";

function Probe() {
  const ua = useUserAgent();
  return <div data-testid="result">{String(ua.hasFullscreen)}</div>;
}

function setProp(target: object, key: PropertyKey, value: unknown) {
  Object.defineProperty(target, key, {
    configurable: true,
    get: () => value,
  });
}

const initialStandalone = Object.getOwnPropertyDescriptor(navigator, "standalone");
const initialMaxTouchPoints = Object.getOwnPropertyDescriptor(navigator, "maxTouchPoints");
const initialFullscreenEnabled = Object.getOwnPropertyDescriptor(document, "fullscreenEnabled");

function restoreProp(target: object, key: PropertyKey, desc: PropertyDescriptor | undefined) {
  if (desc) {
    Object.defineProperty(target, key, desc);
  } else {
    Reflect.deleteProperty(target, key);
  }
}

async function renderHasFullscreen({
  userAgent,
  maxTouchPoints = 0,
  standalone,
  hasStandalone = false,
  fullscreenEnabled = true,
}: {
  userAgent: string;
  maxTouchPoints?: number;
  standalone?: boolean;
  hasStandalone?: boolean;
  fullscreenEnabled?: boolean;
}) {
  cleanup();
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
  setProp(navigator, "maxTouchPoints", maxTouchPoints);
  if (hasStandalone) {
    setProp(navigator, "standalone", standalone);
  } else {
    Reflect.deleteProperty(navigator, "standalone");
  }
  setProp(document, "fullscreenEnabled", fullscreenEnabled);

  await act(() =>
    render(
      <SWRConfig value={{ provider: () => new Map() }}>
        <Suspense fallback={<div>loading</div>}>
          <Probe />
        </Suspense>
      </SWRConfig>,
    ),
  );
  await waitFor(() => {
    if (screen.queryByText("loading")) throw new Error("Still suspended");
  });
  return screen.getByTestId("result").textContent;
}

describe("useUserAgent hasFullscreen", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    restoreProp(navigator, "standalone", initialStandalone);
    restoreProp(navigator, "maxTouchPoints", initialMaxTouchPoints);
    restoreProp(document, "fullscreenEnabled", initialFullscreenEnabled);
  });

  it("is true on desktop Linux Chrome", async () => {
    const result = await renderHasFullscreen({
      userAgent:
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      maxTouchPoints: 0,
      fullscreenEnabled: true,
    });
    expect(result).toBe("true");
  });

  it("is true on desktop macOS Safari", async () => {
    const result = await renderHasFullscreen({
      userAgent:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
      maxTouchPoints: 0,
      fullscreenEnabled: true,
    });
    expect(result).toBe("true");
  });

  it("is false on iPadOS Safari desktop UA", async () => {
    const result = await renderHasFullscreen({
      userAgent:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
      hasStandalone: true,
      standalone: false,
      maxTouchPoints: 5,
      fullscreenEnabled: true,
    });
    expect(result).toBe("false");
  });

  it("is false on iPadOS desktop UA without navigator.standalone", async () => {
    const result = await renderHasFullscreen({
      userAgent:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
      hasStandalone: false,
      maxTouchPoints: 5,
      fullscreenEnabled: true,
    });
    expect(result).toBe("false");
  });

  it("is false on iPadOS Chrome mobile UA", async () => {
    const result = await renderHasFullscreen({
      userAgent:
        "Mozilla/5.0 (iPad; CPU OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/128.0.6613.98 Mobile/15E148 Safari/604.1",
      maxTouchPoints: 5,
      fullscreenEnabled: true,
    });
    expect(result).toBe("false");
  });

  it("is false on iPhone iOS Safari UA", async () => {
    const result = await renderHasFullscreen({
      userAgent:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
      maxTouchPoints: 5,
      fullscreenEnabled: true,
    });
    expect(result).toBe("false");
  });

  it("is false when document.fullscreenEnabled is false", async () => {
    const result = await renderHasFullscreen({
      userAgent:
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      maxTouchPoints: 0,
      fullscreenEnabled: false,
    });
    expect(result).toBe("false");
  });
});
