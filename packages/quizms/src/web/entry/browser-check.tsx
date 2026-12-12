import { type ReactNode, useEffect, useMemo, useRef } from "react";

import { Trans, useLingui } from "@lingui/react/macro";
import { Modal } from "@olinfo/react-components";
import type { IResult } from "ua-parser-js";
import { BrowserName, BrowserType, EngineName, OSName } from "ua-parser-js/enums";

import { hash, useUserAgent } from "~/utils";

type Version = readonly [major: number, minor: number];

function parseVersion(version: string | undefined): Version | undefined {
  if (!version) return undefined;
  const [majorStr, minorStr] = version.split(".");
  const major = Number(majorStr);
  if (!Number.isFinite(major)) return undefined;
  const minor = minorStr === undefined ? 0 : Number(minorStr);
  return [major, Number.isFinite(minor) ? minor : 0];
}

function isVersionLessThan(a: Version, b: Version): boolean {
  return a[0] === b[0] ? a[1] < b[1] : a[0] < b[0];
}

export function BrowserCheck({ children }: { children: ReactNode }) {
  const ua = useUserAgent();
  const { t } = useLingui();

  if (ua.browser.type === BrowserType.INAPP) {
    return (
      <>
        {children}
        <BrowserModal
          message={t`you are using a limited version of the browser.`}
          description={t`For a better experience, we recommend switching to the app you usually use to browse the internet`}
          ua={ua}
        />
      </>
    );
  }

  const rawBrowserName = ua.browser.name?.replace("Mobile ", "");

  let name: string | undefined;
  let browserName: string | undefined;
  let version: Version | undefined;

  if (ua.engine.name === EngineName.BLINK && ua.engine.version) {
    name = BrowserName.CHROMIUM;
    browserName = rawBrowserName;
    version = parseVersion(ua.engine.version);
  } else if (
    ua.engine.name === EngineName.WEBKIT &&
    ua.os.name === OSName.IOS &&
    rawBrowserName !== BrowserName.SAFARI &&
    rawBrowserName !== BrowserName.WEBKIT
  ) {
    // Third-party browsers on iOS/iPadOS (Chrome, Firefox, Edge, ...) use the system WebKit
    // engine, whose feature support matches the iOS version rather than the app's own version.
    name = BrowserName.SAFARI;
    browserName = ua.os.name;
    version = parseVersion(ua.os.version);
  } else {
    name = rawBrowserName;
    browserName = rawBrowserName;
    version =
      parseVersion(ua.browser.version) ??
      (ua.os.name === OSName.IOS ? parseVersion(ua.os.version) : undefined);
  }

  if (!name || !(name in browserVersions) || !version) {
    return (
      <>
        {children}
        <BrowserModal
          message={t`you are using an unsupported browser!`}
          description={t`The platform may not work properly, we recommend using Chrome, Safari or Firefox`}
          ua={ua}
        />
      </>
    );
  }

  if (isVersionLessThan(version, browserVersions[name].minimum)) {
    return (
      <div className="flex grow items-center justify-center m-6 text-center">
        <BrowserWarning
          message={t`you are using an unsupported version of ${browserName}!`}
          description={t`To keep using the platform, you need to update ${browserName} to the latest version.`}
          ua={ua}
        />
      </div>
    );
  }

  if (isVersionLessThan(version, browserVersions[name].recommended)) {
    return (
      <>
        {children}
        <BrowserModal
          message={t`you are using an unsupported version of ${browserName}!`}
          description={t`The platform may not work properly, we recommend updating ${browserName} to the latest version.`}
          ua={ua}
        />
      </>
    );
  }

  return children;
}
BrowserCheck.displayName = "BrowserCheck";

function getSessionItem(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function setSessionItem(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Private mode or blocked storage: ignore persistence errors.
  }
}

function BrowserModal({
  message,
  description,
  ua,
}: {
  message: string;
  description: string;
  ua: IResult;
}) {
  const { t } = useLingui();
  const ref = useRef<HTMLDialogElement>(null);
  const uaHash = useMemo(() => hash(JSON.stringify(ua)), [ua]);

  useEffect(() => {
    const modal = ref.current;
    if (modal && !modal.open && !getSessionItem(`browser-check-shown-${uaHash}`)) {
      modal.onclose = () => setSessionItem(`browser-check-shown-${uaHash}`, "1");
      modal.showModal();
    }
  }, [uaHash]);

  return (
    <Modal ref={ref} title={t`Unsupported browser`}>
      <BrowserWarning message={message} description={description} ua={ua} />
    </Modal>
  );
}
BrowserModal.displayName = "BrowserModal";

function BrowserWarning({
  message,
  description,
  ua,
}: {
  message: string;
  description: string;
  ua: IResult;
}) {
  const browser = ua.browser.name || "???";
  const version = ua.browser.version || "???";
  const device = ua.device.model ? ` (${ua.device.model})` : "";

  return (
    <div className="prose">
      <p>
        <Trans>
          <strong className="text-error">Warning:</strong> {message}
        </Trans>
      </p>
      <p>{description}</p>
      <p className="text-base-content/50">
        <Trans>
          You are using {browser} {version}
          {device}.
        </Trans>
      </p>
    </div>
  );
}
BrowserWarning.displayName = "BrowserWarning";

const browserVersions: Record<string, { minimum: Version; recommended: Version }> = {
  [BrowserName.CHROMIUM]: { minimum: [109, 0], recommended: [120, 0] },
  [BrowserName.FIREFOX]: { minimum: [121, 0], recommended: [126, 0] },
  [BrowserName.SAFARI]: { minimum: [16, 4], recommended: [18, 0] },
};
