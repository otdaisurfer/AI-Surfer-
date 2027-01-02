/** Paid toolkit files. These paths are not public downloads. */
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

const BLOCKED_PATHS = new Set([
  TOOLKIT_PDF_PUBLIC_PATH,
  TOOLKIT_BUNDLE_PUBLIC_PATH,
  TOOLKIT_PDF_ASSET_PATH,
  TOOLKIT_BUNDLE_ASSET_PATH,
]);

export function isBlockedPaidToolkitPdf(pathname: string): boolean {
  return BLOCKED_PATHS.has(pathname);
}

export function toolkitFileFor(kind: string | null): { assetPath: string; fileName: string } | null {
  if (kind === "bundle") {
    return { assetPath: TOOLKIT_BUNDLE_ASSET_PATH, fileName: TOOLKIT_BUNDLE_FILE_NAME };
  }
  if (kind === "toolkit") {
    return { assetPath: TOOLKIT_PDF_ASSET_PATH, fileName: TOOLKIT_PDF_FILE_NAME };
  }
  return null;
}
