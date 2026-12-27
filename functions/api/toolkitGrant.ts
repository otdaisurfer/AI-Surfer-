import { validCheckoutSessionId } from "./toolkitPurchase";

export interface ToolkitGrantEnv { TOOLKIT_GRANT_SECRET?: string }
const COOKIE = "__Host-ai_surfer_toolkit";
const TTL_SECONDS = 15 * 60;
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });
const AAD = encoder.encode("AI SURFER paid toolkit grant v1");

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("Invalid encoding");
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  if (toBase64Url(bytes) !== value) throw new Error("Noncanonical encoding");
  return bytes;
}
function secretBytes(env: ToolkitGrantEnv): Uint8Array<ArrayBuffer> | null {
  try {
    const bytes = fromBase64Url(env.TOOLKIT_GRANT_SECRET ?? "");
    return bytes.length === 32 ? bytes : null;
  } catch { return null; }
}
export function hasToolkitGrantKey(env: ToolkitGrantEnv): boolean { return secretBytes(env) !== null; }

async function key(env: ToolkitGrantEnv): Promise<CryptoKey> {
  const bytes = secretBytes(env);
  if (!bytes) throw new Error("Grant not configured");
  return crypto.subtle.importKey("raw", bytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}
function cookie(value: string, ttl: number): string {
  return `${COOKIE}=${value}; Max-Age=${ttl}; Path=/; Secure; HttpOnly; SameSite=Lax`;
}
export function clearToolkitGrant(): string { return cookie("", 0); }

export async function issueToolkitGrant(sessionId: string, env: ToolkitGrantEnv, now = Date.now()): Promise<string> {
  if (!validCheckoutSessionId(sessionId)) throw new Error("Invalid session");
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: AAD },
    await key(env),
    encoder.encode(JSON.stringify({ sid: sessionId, exp: now + TTL_SECONDS * 1000 })),
  );
  const token = `${toBase64Url(iv)}.${toBase64Url(new Uint8Array(encrypted))}`;
  return cookie(token, TTL_SECONDS);
}

export async function readToolkitGrant(request: Request, env: ToolkitGrantEnv, now = Date.now()): Promise<string | null> {
  const values = (request.headers.get("Cookie") ?? "").split(";").map(v => v.trim())
    .filter(v => v.startsWith(`${COOKIE}=`)).map(v => v.slice(COOKIE.length + 1));
  if (values.length !== 1 || values[0].length > 1024) return null;
  const parts = values[0].split(".");
  if (parts.length !== 2) return null;
  try {
    const iv = fromBase64Url(parts[0]);
    if (iv.length !== 12) return null;
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv, additionalData: AAD },
      await key(env),
      fromBase64Url(parts[1]),
    );
    const data = JSON.parse(decoder.decode(plain)) as { sid?: string; exp?: number };
    if (!validCheckoutSessionId(data.sid ?? null) || typeof data.exp !== "number" ||
        !Number.isSafeInteger(data.exp) || data.exp <= now || data.exp > now + TTL_SECONDS * 1000) return null;
    return data.sid!;
  } catch { return null; }
}
