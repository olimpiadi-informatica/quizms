import useSWR from "swr/immutable";
import { UAParser } from "ua-parser-js";
import { DeviceVendor, OSName } from "ua-parser-js/enums";

export function useUserAgent() {
  const { data } = useSWR("user-agent", getUserAgent, { suspense: true });

  const isAppleMobile =
    data.os.name === OSName.IOS ||
    (data.device.vendor === DeviceVendor.APPLE &&
      (data.device.type != null ||
        (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0)));
  const fullscreenDisabled =
    typeof document !== "undefined" && document.fullscreenEnabled === false;

  const hasFullscreen = !isAppleMobile && !fullscreenDisabled;
  return { ...data, hasFullscreen };
}

async function getUserAgent() {
  const parser = new UAParser();
  const hintedResult = await parser.getResult().withClientHints();
  return hintedResult.withFeatureCheck();
}
