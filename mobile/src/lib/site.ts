import * as WebBrowser from "expo-web-browser";

import type { Palette } from "@/theme";

export const SITE = "https://www.khanz.mn";

/** Pages the app doesn't have yet open the website in an in-app browser sheet. */
export function openSite(path: string, c: Palette) {
  void WebBrowser.openBrowserAsync(path.startsWith("http") ? path : `${SITE}${path}`, {
    controlsColor: c.seal,
    toolbarColor: c.bg,
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
  });
}
