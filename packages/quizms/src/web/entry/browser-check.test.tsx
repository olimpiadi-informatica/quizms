// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { SWRConfig } from "swr";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TestShell, waitForSuspense } from "../test-utils";
import { BrowserCheck } from "./browser-check";

async function renderBrowserCheck(userAgent: string) {
  cleanup();
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
  await act(() =>
    render(
      <SWRConfig value={{ provider: () => new Map() }}>
        <TestShell>
          <BrowserCheck>
            <div>App content</div>
          </BrowserCheck>
        </TestShell>
      </SWRConfig>,
    ),
  );
  await waitForSuspense();
}

describe("BrowserCheck", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.stubGlobal("Buffer", undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it("allows Safari 18.1 without warnings", async () => {
    await renderBrowserCheck(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
    );
    expect(screen.getByText("App content")).toBeInTheDocument();
    expect(document.querySelector("dialog")).toBeNull();
  });

  it("shows a dismissible modal without crashing for Safari 17.6 when Buffer is undefined", async () => {
    await renderBrowserCheck(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15",
    );
    expect(screen.getByText("App content")).toBeInTheDocument();
    const dialog = document.querySelector("dialog");
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveTextContent(/versione di Safari non supportata/);
  });

  it("allows Safari 16.4, 16.6, and 16.10 with a warning modal instead of hard blocking", async () => {
    const uas = [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Safari/605.1.15",
      "Mozilla/5.0 (iPad; CPU OS 16_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.10 Safari/605.1.15",
    ];
    for (const ua of uas) {
      sessionStorage.clear();
      await renderBrowserCheck(ua);
      expect(screen.getByText("App content")).toBeInTheDocument();
      expect(document.querySelector("dialog")).toHaveAttribute("open");
    }
  });

  it("blocks Safari 16.3 and 15.8", async () => {
    const uas = [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.3 Safari/605.1.15",
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.8 Safari/605.1.15",
    ];
    for (const ua of uas) {
      await renderBrowserCheck(ua);
      expect(screen.queryByText("App content")).not.toBeInTheDocument();
      expect(document.querySelector("dialog")).toBeNull();
      expect(screen.getByText(/versione di Safari non supportata/)).toBeInTheDocument();
    }
  });

  it("allows iPadOS 18.1 Chrome and Edge without warnings", async () => {
    const uas = [
      "Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 EdgiOS/131.0.2903.70 Mobile/15E148 Safari/605.1.15",
    ];
    for (const ua of uas) {
      await renderBrowserCheck(ua);
      expect(screen.getByText("App content")).toBeInTheDocument();
      expect(document.querySelector("dialog")).toBeNull();
    }
  });

  it("shows an iOS-version warning modal for iPadOS 17.6 Chrome", async () => {
    await renderBrowserCheck(
      "Mozilla/5.0 (iPad; CPU OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/128.0.6613.98 Mobile/15E148 Safari/604.1",
    );
    expect(screen.getByText("App content")).toBeInTheDocument();
    const dialog = document.querySelector("dialog");
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveTextContent(/versione di iOS non supportata/);
  });

  it("blocks iPadOS 16.3 Chrome and 16.2 Firefox based on iOS WebKit version", async () => {
    const uas = [
      "Mozilla/5.0 (iPad; CPU OS 16_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/128.0.6613.98 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (iPad; CPU OS 16_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/132.0 Mobile/15E148 Safari/605.1.15",
    ];
    for (const ua of uas) {
      await renderBrowserCheck(ua);
      expect(screen.queryByText("App content")).not.toBeInTheDocument();
      expect(screen.getByText(/versione di iOS non supportata/)).toBeInTheDocument();
    }
  });

  it("handles iOS in-app browsers without crashing", async () => {
    await renderBrowserCheck(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/21F79 Instagram 330.0.0.23.92",
    );
    expect(screen.getByText("App content")).toBeInTheDocument();
    const dialog = document.querySelector("dialog");
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveTextContent(/versione limitata del browser/);
  });

  it("does not crash if sessionStorage throws", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Blocked", "SecurityError");
    });

    await renderBrowserCheck(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Safari/605.1.15",
    );
    expect(screen.getByText("App content")).toBeInTheDocument();
    expect(document.querySelector("dialog")).toHaveAttribute("open");
  });

  it("enforces Chromium and Firefox thresholds", async () => {
    await renderBrowserCheck(
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    );
    expect(screen.getByText("App content")).toBeInTheDocument();
    expect(document.querySelector("dialog")).toBeNull();

    await renderBrowserCheck(
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36",
    );
    expect(screen.getByText("App content")).toBeInTheDocument();
    expect(document.querySelector("dialog")).toHaveAttribute("open");

    await renderBrowserCheck(
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36",
    );
    expect(screen.queryByText("App content")).not.toBeInTheDocument();
    expect(screen.getByText(/versione di Chrome non supportata/)).toBeInTheDocument();

    await renderBrowserCheck(
      "Mozilla/5.0 (X11; Linux x86_64; rv:126.0) Gecko/20100101 Firefox/126.0",
    );
    expect(screen.getByText("App content")).toBeInTheDocument();
    expect(document.querySelector("dialog")).toBeNull();

    await renderBrowserCheck(
      "Mozilla/5.0 (X11; Linux x86_64; rv:125.0) Gecko/20100101 Firefox/125.0",
    );
    expect(screen.getByText("App content")).toBeInTheDocument();
    expect(document.querySelector("dialog")).toHaveAttribute("open");

    await renderBrowserCheck(
      "Mozilla/5.0 (X11; Linux x86_64; rv:120.0) Gecko/20100101 Firefox/120.0",
    );
    expect(screen.queryByText("App content")).not.toBeInTheDocument();
    expect(screen.getByText(/versione di Firefox non supportata/)).toBeInTheDocument();
  });
});
