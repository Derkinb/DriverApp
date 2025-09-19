import Constants from "expo-constants";
import * as FileSystem from "expo-file-system";

type Payload = Record<string, any>;

/** Wysyła PDF do Google Apps Script (Drive/Sheets) */
export async function uploadViaAppsScript(fileUri: string, payload: Payload) {
  // config z app.json -> "extra"
  const extra: any =
    (Constants as any).expoConfig?.extra ??
    (Constants as any).manifest?.extra ??
    {};

  const url: string = String(extra.APPS_SCRIPT_URL || "");
  const apiKey: string = String(extra.APPS_SCRIPT_API_KEY || "");

  if (!url.endsWith("/exec")) {
    throw new Error("APPS_SCRIPT_URL musi kończyć się na /exec");
  }
  if (!apiKey) {
    throw new Error("Brak APPS_SCRIPT_API_KEY (app.json -> extra)");
  }

  // 1) Czytamy PDF jako SUROWE base64 (bez żadnych prefiksów)
  const base64 = await FileSystem.readAsStringAsync(fileUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  // 2) Wysyłamy JSON
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...payload,
      api_key: apiKey,
      // ważne: surowe base64 (BEZ "data:application/pdf;base64,")
      fileBase64: base64,
    }),
  });

  const text = await res.text();
  let json: any;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
  if (!res.ok || !json?.ok) {
    throw new Error(json?.error || `HTTP ${res.status}`);
  }
  return json; // np. { ok:true, url, fileId, sheetRow }
}
