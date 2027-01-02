import WhatsAppContactLink from "./WhatsAppContactLink";
import { useLocation } from "react-router-dom";

const PAGES = new Set([
  "/pricing",
  "/products",
  "/about",
  "/aeo-wave-audit",
  "/contact",
  "/services",
  "/toolkit",
  "/wave-check",
  "/wave-audit",
]);

export default function PublicDiscoverFooter() {
  const { pathname } = useLocation();
  if (!PAGES.has(pathname)) return null;

  return (
    <footer aria-label="Guides and episodes" className="border-t border-cyan-300/20 bg-slate-950 px-5 py-8 text-sm text-slate-300">
      <nav className="mx-auto flex max-w-6xl flex-wrap gap-x-5 gap-y-2">
        {pathname !== "/contact" && <WhatsAppContactLink />}
        <a className="font-bold text-cyan-200 hover:text-white" href="/blog/">AI and AEO guides</a>
        <a className="font-bold text-cyan-200 hover:text-white" href="/episodes/">Episodes</a>
        <a className="font-bold text-cyan-200 hover:text-white" href="/blog/how-to-get-ai-help-for-your-small-business/">Get AI help</a>
        <a className="font-bold text-cyan-200 hover:text-white" href="/charleston-ai-automation/">Charleston AI automation</a>
        <a className="font-bold text-cyan-200 hover:text-white" href="/blog/how-to-check-if-chatgpt-mentions-your-business/">Check ChatGPT mentions</a>
        <a className="font-bold text-cyan-200 hover:text-white" href="/blog/what-is-an-aeo-check/">What is an AEO check?</a>
        <a className="font-bold text-cyan-200 hover:text-white" href="/blog/charleston-small-business-chatgpt-google-ai-overviews/">Charleston ChatGPT and AI Overviews</a>
        <a className="font-bold text-cyan-200 hover:text-white" href="/blog/what-does-an-aeo-audit-include-and-cost/">AEO audit cost</a>
      </nav>
    </footer>
  );
}
