// Meta Pixel helpers. The pixel ID comes from VITE_META_PIXEL_ID.
// When the env var is unset, every helper no-ops so local and preview builds stay quiet.

import { TOOLKIT_NAME, TOOLKIT_PRICE } from "../pages/toolkit/constants";

type MetaParams = Record<string, unknown>;

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & { loaded?: boolean; queue?: unknown[] };
    _fbq?: Window["fbq"];
  }
}

const PIXEL_SCRIPT_SRC = "https://connect.facebook.net/en_US/fbevents.js";
const PURCHASE_STORAGE_KEY = "ai-surfer:meta-purchase:toolkit-67";
const TOOLKIT_THANK_YOU_PATHS = new Set(["/toolkit-download", "/toolkit-access"]);

let initialized = false;

export function getMetaPixelId(): string {
  const value = import.meta.env.VITE_META_PIXEL_ID;
  return typeof value === "string" ? value.trim() : "";
}

function pixelReady(): boolean {
  return typeof window !== "undefined" && typeof window.fbq === "function" && Boolean(getMetaPixelId());
}

function loadPixelScript() {
  if (typeof document === "undefined") return;
  if (document.querySelector(`script[src="${PIXEL_SCRIPT_SRC}"]`)) return;
  const script = document.createElement("script");
  script.async = true;
  script.src = PIXEL_SCRIPT_SRC;
  document.head.append(script);
}

function ensureFbq() {
  if (typeof window === "undefined") return;
  if (typeof window.fbq === "function") return;

  const fbq = function (...args: unknown[]) {
    (fbq.queue ??= []).push(args);
  } as NonNullable<Window["fbq"]>;
  fbq.queue = [];
  window.fbq = fbq;
  window._fbq = fbq;
}

export function hideToolkitCheckoutSessionFromAddressBar() {
  if (typeof window === "undefined") return;
  if (!TOOLKIT_THANK_YOU_PATHS.has(window.location.pathname)) return;
  const url = new URL(window.location.href);
  if (!url.searchParams.has("session_id")) return;
  url.searchParams.delete("session_id");
  window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
}

export function initMetaPixel() {
  const pixelId = getMetaPixelId();
  if (!pixelId || typeof window === "undefined") return;
  hideToolkitCheckoutSessionFromAddressBar();
  ensureFbq();
  loadPixelScript();
  if (initialized) return;
  initialized = true;
  window.fbq?.("init", pixelId);
}

export function trackMetaEvent(name: string, params: MetaParams = {}, custom = false) {
  if (!pixelReady()) return;
  hideToolkitCheckoutSessionFromAddressBar();
  window.fbq?.(custom ? "trackCustom" : "track", name, params);
}

export function trackMetaPageView() {
  initMetaPixel();
  trackMetaEvent("PageView");
}

export function trackMetaLead() {
  trackMetaEvent("Lead", { content_name: "Free AI Wave Check" });
}

export function trackMetaWaveCheckStart() {
  trackMetaEvent("WaveCheckStart", { content_name: "Free AI Wave Check" }, true);
}

export function trackMetaInitiateCheckout(offer: { name: string; price: number }) {
  trackMetaEvent("InitiateCheckout", {
    content_name: offer.name,
    value: offer.price,
    currency: "USD",
  });
}

export function trackMetaToolkitPurchase() {
  if (typeof window === "undefined") return;
  try {
    if (window.localStorage.getItem(PURCHASE_STORAGE_KEY) || window.sessionStorage.getItem(PURCHASE_STORAGE_KEY)) {
      return;
    }
    window.localStorage.setItem(PURCHASE_STORAGE_KEY, "1");
    window.sessionStorage.setItem(PURCHASE_STORAGE_KEY, "1");
  } catch {
    // Storage can be blocked; still fire once for this page load.
  }
  trackMetaEvent("Purchase", {
    content_name: TOOLKIT_NAME,
    value: TOOLKIT_PRICE,
    currency: "USD",
  });
}

export function resetMetaPixelForTests() {
  initialized = false;
}
