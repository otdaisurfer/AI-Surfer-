// Only the verified business project may serve the approved, content-addressed object.
// Neither storage credentials nor the raw storage URL are sent to customers.
export interface ToolkitStorageEnv {
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  TOOLKIT_PDF_SHA256?: string;
}
const PROJECT_ORIGIN = "https://mkgnyarwiscttobnytin.supabase.co";
const OBJECT_PREFIX = "/storage/v1/object/authenticated/toolkit-paid/complete/revisions/";
const MAX_BYTES = 5 * 1024 * 1024;
export const COMPLETE_PDF_FILENAME = "AI-Wave-Check-Toolkit-and-Visibility-Report.pdf";

export function toolkitStorageConfigured(env: ToolkitStorageEnv): boolean {
  return (env.SUPABASE_URL ?? "").replace(/\/$/, "") === PROJECT_ORIGIN &&
    Boolean(env.SUPABASE_SERVICE_ROLE_KEY && /^[a-f0-9]{64}$/.test(env.TOOLKIT_PDF_SHA256 ?? ""));
}

export async function readPrivateToolkit(env: ToolkitStorageEnv, fetchStorage: typeof fetch = fetch): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!toolkitStorageConfigured(env)) return null;
  // The digest is a validated server configuration value, never a client parameter.
  // A miss is a denial; do not fall back to the historical unversioned object.
  const expected = env.TOOLKIT_PDF_SHA256!;
  const objectPath = OBJECT_PREFIX + expected + "/approved-28-page.pdf";
  try {
    const response = await fetchStorage(PROJECT_ORIGIN + objectPath, {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
        "Cache-Control": "no-store",
        Accept: "application/pdf",
      },
      redirect: "error",
    });
    const length = response.headers.get("Content-Length");
    if (!response.ok || response.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/pdf" ||
        (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_BYTES)) || !response.body) return null;

    const chunks: Uint8Array[] = [];
    let size = 0;
    const reader = response.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) { await reader.cancel(); return null; }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") return null;
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    const hash = Array.from(digest, b => b.toString(16).padStart(2, "0")).join("");
    return hash === expected ? bytes : null;
  } catch { return null; }
}
