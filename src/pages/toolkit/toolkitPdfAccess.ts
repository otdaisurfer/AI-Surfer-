/** Paid $67 AI Wave Check Toolkit. Not served from a public static path. */
export const TOOLKIT_PDF_FILE_NAME = "AI-Wave-Check-Toolkit.pdf";

/** Old public URL. Requests here are rejected so the file cannot be downloaded by guessing the name. */
export const TOOLKIT_PDF_PUBLIC_PATH = "/downloads/AI-Wave-Check-Toolkit.pdf";

/** Static asset fetched only by the download function. Direct requests are rejected. */
export const TOOLKIT_PDF_ASSET_PATH = "/private-downloads/AI-Wave-Check-Toolkit.pdf";

/**
 * Capability token for the post-purchase page. Unguessable, and not the old public filename.
 * Buyers receive it as the download link on /toolkit-download.
 */
export const TOOLKIT_PDF_TOKEN = "36891e6326a9e5a65df5d6078bc50b0ad0aa74d7dd32281bdd7398b63b2743bd";

export const TOOLKIT_PDF_DOWNLOAD_HREF = `/api/toolkit-pdf?token=${TOOLKIT_PDF_TOKEN}`;

export function isBlockedPaidToolkitPdf(pathname: string): boolean {
  return pathname === TOOLKIT_PDF_PUBLIC_PATH || pathname === TOOLKIT_PDF_ASSET_PATH;
}
