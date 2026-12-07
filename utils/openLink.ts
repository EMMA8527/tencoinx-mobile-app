import { Linking } from "react-native";
import * as WebBrowser from "expo-web-browser";

/** Opens a web page in the in-app browser, falling back to the system browser. */
export async function openExternalLink(url: string): Promise<void> {
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch {
    await Linking.openURL(url);
  }
}
