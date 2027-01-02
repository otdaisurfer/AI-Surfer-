import walkthroughs from "../src/pages/products/walkthroughs.json";

/** React routes served by the SPA. Static files such as /blog are discovered from the asset response, not this list. */
export const APP_ROUTE_PATTERNS = [
  "/",
  "/pricing",
  "/products",
  "/products/:slug",
  "/products/wave-check-toolkit-complete",
  "/lead-leak-finder",
  "/about",
  "/aeo-wave-audit",
  "/contact",
  "/support",
  "/services",
  "/wave-starter/success",
  "/privacy",
  "/terms",
  "/reviews",
  "/wave-audit",
  "/wave-check",
  "/toolkit",
  "/toolkit-access",
  "/toolkit-download",
  "/login",
  "/reset-password",
  "/audit/success",
  "/audit/checkout",
  "/wave-starter/checkout",
  "/toolkit/checkout",
  "/audit/intake",
  "/audit/report/:orderId",
  "/launch-desk",
  "/ai-fin/owner",
  "/members",
  "/members/pricing",
  "/members/products/:slug",
  "/members/prompt-architect",
  "/dashboard",
  "/ai-dashboard",
] as const;

export function normalizePathname(pathname: string): string {
  const path = pathname.split("?")[0]?.split("#")[0] || "/";
  if (path.length > 1 && path.endsWith("/")) return path.slice(0, -1);
  return path || "/";
}

export function samePath(left: string, right: string): boolean {
  return normalizePathname(left) === normalizePathname(right);
}

function matchPattern(pattern: string, pathname: string): boolean {
  if (pattern === "/") return pathname === "/";
  const expected = pattern.split("/").filter(Boolean);
  const actual = pathname.split("/").filter(Boolean);
  if (expected.length !== actual.length) return false;
  return expected.every((segment, index) => segment.startsWith(":") || segment === actual[index]);
}

export function isAppRoute(pathname: string): boolean {
  const path = normalizePathname(pathname);
  if (path === "/products/wave-check-toolkit-complete") return true;
  if (path.startsWith("/products/")) return walkthroughs.some(item => path === `/products/${item.slug}`);
  return APP_ROUTE_PATTERNS.some((pattern) => matchPattern(pattern, path));
}

const PATH_META = /<meta\s+name="aisurfer-path"\s+content="([^"]*)"\s*\/?>/i;

export function declaredContentPath(html: string): string | null {
  const match = PATH_META.exec(html);
  return match ? match[1] : null;
}

export function isStaticAssetPath(pathname: string): boolean {
  return /\/[^/]+\.[A-Za-z0-9]{1,8}$/.test(pathname);
}
