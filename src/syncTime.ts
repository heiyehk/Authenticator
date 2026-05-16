import { UserSettings } from "./models/settings";

export async function syncTimeWithGoogle(): Promise<string> {
  await UserSettings.updateItems();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch("https://www.google.com/generate_204", {
      method: "HEAD",
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const date = response.headers.get("date");
    if (!date) {
      return "updateFailure";
    }

    const serverTime = new Date(date).getTime();
    const clientTime = new Date().getTime();
    const offset = Math.round((serverTime - clientTime) / 1000);

    if (Math.abs(offset) <= 300) {
      UserSettings.items.offset = Math.round((serverTime - clientTime) / 1000);
      UserSettings.commitItems();
      return "updateSuccess";
    } else {
      return "clock_too_far_off";
    }
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof DOMException && error.name === "AbortError") {
      return "updateFailure";
    }
    throw error as Error;
  }
}
