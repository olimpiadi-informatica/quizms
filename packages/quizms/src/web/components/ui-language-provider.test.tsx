// @vitest-environment happy-dom
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { i18n, useLingui } from "~/i18n";
import { contestsLanguages } from "~/utils";
import { makeContest, renderInStudentProvider } from "~/web/test-utils";

import {
  pickUiLanguage,
  UiLanguageProvider,
  UiLanguageRoot,
  UiLanguageScope,
  UiLanguageSelect,
  useLocalize,
} from "./ui-language-provider";

/** Shows the active UI locale. */
function Locale() {
  const { i18n } = useLingui();
  return <p>locale: {i18n.locale}</p>;
}

function setUrl(search: string) {
  window.history.replaceState(null, "", `/${search}`);
}

beforeEach(() => {
  setUrl("");
  localStorage.clear();
});

afterEach(() => {
  setUrl("");
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("pickUiLanguage", () => {
  it("uses the language chosen by the user", () => {
    expect(pickUiLanguage(["it", "en"], "en", ["it"])).toBe("en");
  });

  it("ignores a chosen language that is not available", () => {
    expect(pickUiLanguage(["it", "en"], "fr", [])).toBe("it");
  });

  it("uses the first available language the browser asks for", () => {
    expect(pickUiLanguage(["it", "en"], undefined, ["de-DE", "en-US", "it"])).toBe("en");
  });

  it("falls back to the first language", () => {
    expect(pickUiLanguage(["en", "it"], undefined, ["fr"])).toBe("en");
    expect(pickUiLanguage([], undefined, [])).toBe("it");
  });
});

describe("contestsLanguages", () => {
  it("merges the languages of the contests", () => {
    const contests = [
      makeContest({ languages: ["it", "en"] }),
      makeContest({ languages: ["en", "fr"] }),
    ];
    expect(contestsLanguages(contests)).toEqual(["it", "en", "fr"]);
  });

  it("treats contests without languages as Italian", () => {
    expect(contestsLanguages([{}])).toEqual(["it"]);
    expect(contestsLanguages([])).toEqual(["it"]);
  });
});

describe("UiLanguageRoot", () => {
  it("is in Italian by default", async () => {
    await act(() => render(<UiLanguageRoot>{<Locale />}</UiLanguageRoot>));
    expect(screen.getByText("locale: it")).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("it");
  });

  it("uses the language of the URL", async () => {
    setUrl("?lang=en");
    await act(() => render(<UiLanguageRoot>{<Locale />}</UiLanguageRoot>));
    expect(screen.getByText("locale: en")).toBeInTheDocument();
  });

  it("uses the language saved on a previous visit", async () => {
    localStorage.setItem("quizms_ui_language", "en");
    await act(() => render(<UiLanguageRoot>{<Locale />}</UiLanguageRoot>));
    expect(screen.getByText("locale: en")).toBeInTheDocument();
  });
});

describe("UiLanguageProvider", () => {
  it("gives the page the language of the innermost provider", async () => {
    const { rerender } = await act(() =>
      render(
        <UiLanguageProvider language="it">
          <UiLanguageProvider language="en">
            <Locale />
          </UiLanguageProvider>
        </UiLanguageProvider>,
      ),
    );
    expect(document.documentElement.lang).toBe("en");
    expect(i18n.locale).toBe("en");

    await act(() =>
      rerender(
        <UiLanguageProvider language="it">
          <Locale />
        </UiLanguageProvider>,
      ),
    );
    expect(document.documentElement.lang).toBe("it");
    expect(i18n.locale).toBe("it");
  });
});

describe("UiLanguageScope", () => {
  async function renderScope(languages: string[]) {
    await act(() =>
      render(
        <UiLanguageRoot>
          <UiLanguageScope languages={languages}>
            <UiLanguageSelect />
            <Locale />
          </UiLanguageScope>
        </UiLanguageRoot>,
      ),
    );
  }

  it("offers the given languages and remembers the choice", async () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["it-IT"]);
    const user = userEvent.setup();
    await renderScope(["it", "en"]);

    const button = screen.getByRole("button", { name: "Lingua / Language" });
    expect(button).toHaveTextContent("IT");
    expect(button.querySelector("svg")).toBeInTheDocument();
    expect(screen.getByText("locale: it")).toBeInTheDocument();

    await user.click(button);
    await user.click(screen.getByRole("button", { name: "EN" }));

    expect(button).toHaveTextContent("EN");
    expect(screen.getByText("locale: en")).toBeInTheDocument();
    expect(localStorage.getItem("quizms_ui_language")).toBe("en");
  });

  it("hides the selector with a single language", async () => {
    await renderScope(["en"]);
    expect(screen.queryByRole("button", { name: "Lingua / Language" })).not.toBeInTheDocument();
    expect(screen.getByText("locale: en")).toBeInTheDocument();
  });

  it("falls back to English for a language without messages", async () => {
    await renderScope(["de"]);
    expect(screen.getByText("locale: en")).toBeInTheDocument();
  });
});

describe("StudentProvider", () => {
  it("shows the UI in the statement language", async () => {
    await renderInStudentProvider(<Locale />, {
      contest: makeContest({ languages: ["it", "en"] }),
      language: "en",
    });
    expect(screen.getByText("locale: en")).toBeInTheDocument();
  });
});

describe("useLocalize", () => {
  function ContestName() {
    const localize = useLocalize();
    return <p>name: {localize({ it: "Gara", en: "Contest", de: "Wettbewerb" })}</p>;
  }

  it("uses the statement language for students", async () => {
    await renderInStudentProvider(<ContestName />, {
      contest: makeContest({ languages: ["it", "en"] }),
      language: "en",
    });
    expect(screen.getByText("name: Contest")).toBeInTheDocument();
  });

  it("uses the language without a UI catalog too", async () => {
    await act(() =>
      render(
        <UiLanguageProvider language="de">
          <ContestName />
          <Locale />
        </UiLanguageProvider>,
      ),
    );
    expect(screen.getByText("name: Wettbewerb")).toBeInTheDocument();
    expect(screen.getByText("locale: en")).toBeInTheDocument();
  });
});
