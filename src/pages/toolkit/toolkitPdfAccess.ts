/** Legacy paths remain blocked, even after removing paid files from the build. */
export const TOOLKIT_PDF_PUBLIC_PATH = "/downloads/AI-Wave-Check-Toolkit.pdf";
export const TOOLKIT_BUNDLE_PUBLIC_PATH = "/downloads/AI-Wave-Check-Toolkit-and-Visibility-Report.pdf";

export const TOOLKIT_PDF_ASSET_PATH = "/private-downloads/AI-Wave-Check-Toolkit.pdf";
export const TOOLKIT_BUNDLE_ASSET_PATH = "/private-downloads/AI-Wave-Check-Toolkit-and-Visibility-Report.pdf";

export const TOOLKIT_PDF_FILE_NAME = "AI-Wave-Check-Toolkit.pdf";
export const TOOLKIT_BUNDLE_FILE_NAME = "AI-Wave-Check-Toolkit-and-Visibility-Report.pdf";

/** Payment Links that sell the paid toolkit. Used only for server-side purchase checks. */
export const TOOLKIT_PAYMENT_LINK_URLS = [
  "https://buy.stripe.com/14AeVd0hl7lg5aO9ZZ4gg0z",
  "https://buy.stripe.com/4gMbJ11lp9to1YC5JJ4gg0y",
] as const;

const BLOCKED_FILENAMES = new Set([
  TOOLKIT_PDF_FILE_NAME.toLowerCase(),
  TOOLKIT_BUNDLE_FILE_NAME.toLowerCase(),
  "approved-28-page.pdf",
]);

export function isBlockedPaidToolkitPdf(pathname: string): boolean {
  try {
    const decoded = decodeURIComponent(pathname).replace(/\/+$|^\/+/g, "");
    const normalized = ("/" + decoded.split("/").filter(Boolean).join("/")).toLowerCase();
    return BLOCKED_FILENAMES.has(normalized.split("/").pop() || "") || normalized.startsWith("/private-downloads/");
  } catch { return true; }
}
